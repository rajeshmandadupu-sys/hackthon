from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.agents.supply_agent import compute_stock_status
from app.api.deps import get_current_user, record_audit, require_roles
from app.core.database import get_db
from app.models.models import EmergencyRequest, InventoryItem, User, Warehouse
from app.schemas.schemas import (
    InventoryAllocateRequest,
    InventoryCreate,
    InventoryOut,
    InventoryUpdate,
    WarehouseOut,
)
from app.services.ws_manager import ws_manager

router = APIRouter(prefix="/api/inventory", tags=["Inventory"])


def _to_out(item: InventoryItem, warehouses: dict) -> InventoryOut:
    wh = warehouses.get(item.warehouse_id)
    return InventoryOut(
        id=item.id,
        product_id=item.product_id,
        product_name=item.product_name,
        category=item.category,
        available_quantity=item.available_quantity,
        required_quantity=item.required_quantity,
        unit=item.unit,
        warehouse_id=item.warehouse_id,
        warehouse_name=wh.name if wh else "Unknown",
        expiry_date=item.expiry_date,
        stock_status=item.stock_status,
        updated_at=item.updated_at,
    )


@router.get("/warehouses", response_model=List[WarehouseOut])
def list_warehouses(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    return db.query(Warehouse).order_by(Warehouse.code.asc()).all()


@router.get("", response_model=List[InventoryOut])
def list_inventory(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    warehouse_id: Optional[int] = Query(default=None),
    low_stock_only: bool = Query(default=False),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    q = db.query(InventoryItem)
    if category:
        q = q.filter(InventoryItem.category == category)
    if warehouse_id:
        q = q.filter(InventoryItem.warehouse_id == warehouse_id)
    if low_stock_only:
        q = q.filter(InventoryItem.stock_status.in_(["LOW_STOCK", "CRITICAL_SHORTAGE", "OUT_OF_STOCK"]))

    items = q.order_by(InventoryItem.id.asc()).all()
    if search:
        s = search.strip().lower()
        items = [i for i in items if s in i.product_name.lower() or s in i.product_id.lower()]

    warehouses = {w.id: w for w in db.query(Warehouse).all()}
    return [_to_out(i, warehouses) for i in items]


@router.post("", response_model=InventoryOut)
async def create_inventory_item(
    payload: InventoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander", "logistics"])),
):
    if db.query(InventoryItem).filter(InventoryItem.product_id == payload.product_id).first():
        raise HTTPException(status_code=400, detail="Product ID already exists")
    wh = db.query(Warehouse).filter(Warehouse.id == payload.warehouse_id).first()
    if not wh:
        raise HTTPException(status_code=404, detail="Warehouse not found")

    status = compute_stock_status(payload.available_quantity, payload.required_quantity)
    item = InventoryItem(
        product_id=payload.product_id,
        product_name=payload.product_name,
        category=payload.category,
        available_quantity=payload.available_quantity,
        required_quantity=payload.required_quantity,
        unit=payload.unit,
        warehouse_id=payload.warehouse_id,
        expiry_date=payload.expiry_date,
        stock_status=status,
    )
    db.add(item)
    record_audit(db, current_user, "CREATE_INVENTORY", payload.product_id, payload.product_name)
    db.commit()
    db.refresh(item)
    await ws_manager.broadcast("inventory_updated", {"product_id": item.product_id, "available_quantity": item.available_quantity})
    return _to_out(item, {wh.id: wh})


@router.patch("/{item_id}", response_model=InventoryOut)
async def update_inventory_item(
    item_id: int,
    payload: InventoryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander", "logistics"])),
):
    item = db.query(InventoryItem).filter(InventoryItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")

    data = payload.model_dump(exclude_unset=True)
    if "available_quantity" in data and data["available_quantity"] < 0:
        raise HTTPException(status_code=400, detail="Available quantity cannot be negative")

    for field, val in data.items():
        setattr(item, field, val)
    item.stock_status = compute_stock_status(item.available_quantity, item.required_quantity)

    record_audit(db, current_user, "UPDATE_INVENTORY", item.product_id, f"Qty={item.available_quantity}")
    db.commit()
    db.refresh(item)
    warehouses = {w.id: w for w in db.query(Warehouse).all()}
    await ws_manager.broadcast("inventory_updated", {"product_id": item.product_id, "available_quantity": item.available_quantity})
    return _to_out(item, warehouses)


@router.post("/{item_id}/allocate", response_model=InventoryOut)
async def allocate_inventory(
    item_id: int,
    payload: InventoryAllocateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander", "logistics"])),
):
    item = db.query(InventoryItem).filter(InventoryItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")

    req = db.query(EmergencyRequest).filter(EmergencyRequest.id == payload.request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Emergency request not found")
    if req.status not in ("Approved", "Dispatched"):
        raise HTTPException(status_code=400, detail="Inventory can only be allocated to Approved or Dispatched requests")

    if item.available_quantity < payload.quantity:
        raise HTTPException(
            status_code=400,
            detail=f"Negative inventory prevented: requested {payload.quantity}, only {item.available_quantity} available.",
        )

    item.available_quantity -= payload.quantity
    item.stock_status = compute_stock_status(item.available_quantity, item.required_quantity)
    req.assigned_warehouse_id = item.warehouse_id
    req.inventory_item_id = item.id
    hist = list(req.history or [])
    hist.append({
        "timestamp": item.updated_at.isoformat(),
        "actor": current_user.email,
        "action": "INVENTORY_ALLOCATED",
        "note": f"Allocated {payload.quantity} {item.unit} of {item.product_name} ({item.product_id}).",
    })
    req.history = hist

    record_audit(db, current_user, "ALLOCATE_INVENTORY", item.product_id, f"{payload.quantity} -> {req.request_code}")
    db.commit()
    db.refresh(item)
    warehouses = {w.id: w for w in db.query(Warehouse).all()}
    await ws_manager.broadcast("inventory_allocated", {"product_id": item.product_id, "request_code": req.request_code})
    return _to_out(item, warehouses)


@router.delete("/{item_id}")
async def delete_inventory_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander"])),
):
    item = db.query(InventoryItem).filter(InventoryItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    pid = item.product_id
    db.delete(item)
    record_audit(db, current_user, "DELETE_INVENTORY", pid, "Deleted SKU with authorization")
    db.commit()
    return {"deleted": True, "product_id": pid}
