from typing import Any, Dict, List
from sqlalchemy.orm import Session
from app.agents.base import AgentOutput
from app.models.models import EmergencyRequest, InventoryItem, Warehouse


def compute_stock_status(available: int, required: int) -> str:
    if available <= 0:
        return "OUT_OF_STOCK"
    if required > 0 and available < max(1, int(required * 0.25)):
        return "CRITICAL_SHORTAGE"
    if required > 0 and available < required:
        return "LOW_STOCK"
    return "OPTIMAL"


async def run_supply_agent(db: Session) -> Dict[str, Any]:
    items: List[InventoryItem] = db.query(InventoryItem).all()
    warehouses = {w.id: w for w in db.query(Warehouse).all()}
    pending_requests: List[EmergencyRequest] = (
        db.query(EmergencyRequest)
        .filter(EmergencyRequest.status.in_(["Pending", "Under Review", "Approved"]))
        .all()
    )

    shortages: List[Dict[str, Any]] = []
    total_available = 0
    for item in items:
        # Guard against negative inventory
        if item.available_quantity < 0:
            item.available_quantity = 0
        item.stock_status = compute_stock_status(item.available_quantity, item.required_quantity)
        total_available += item.available_quantity
        if item.stock_status in ("LOW_STOCK", "CRITICAL_SHORTAGE", "OUT_OF_STOCK"):
            deficit = max(0, item.required_quantity - item.available_quantity)
            shortages.append({
                "product_id": item.product_id,
                "product_name": item.product_name,
                "category": item.category,
                "warehouse_id": item.warehouse_id,
                "warehouse_name": warehouses[item.warehouse_id].name if item.warehouse_id in warehouses else "Unknown",
                "available_quantity": item.available_quantity,
                "required_quantity": item.required_quantity,
                "deficit": deficit,
                "stock_status": item.stock_status,
            })

    db.commit()

    # Match pending requests to warehouse stock without exceeding available_quantity
    proposed_allocations: List[Dict[str, Any]] = []
    # Track virtual remaining stock during planning so two recommendations don't oversubscribe
    virtual_stock = {item.id: item.available_quantity for item in items}

    priority_rank = {"CRITICAL": 4, "HIGH": 3, "MEDIUM": 2, "LOW": 1}
    sorted_reqs = sorted(
        pending_requests,
        key=lambda r: (priority_rank.get(r.priority, 0), r.quantity),
        reverse=True,
    )

    for req in sorted_reqs:
        matched_item = None
        if req.inventory_item_id:
            matched_item = next((i for i in items if i.id == req.inventory_item_id), None)
        if matched_item is None:
            # Find best matching item by keyword in required_supplies or category
            req_lower = req.required_supplies.lower()
            candidates = [
                i for i in items
                if (i.product_name.lower() in req_lower or req_lower in i.product_name.lower() or i.category.lower() in req_lower)
                and virtual_stock.get(i.id, 0) > 0
            ]
            if not candidates:
                candidates = [i for i in items if virtual_stock.get(i.id, 0) > 0]
            candidates.sort(key=lambda i: virtual_stock.get(i.id, 0), reverse=True)
            matched_item = candidates[0] if candidates else None

        if matched_item and virtual_stock.get(matched_item.id, 0) > 0:
            alloc_qty = min(req.quantity, virtual_stock[matched_item.id])
            virtual_stock[matched_item.id] -= alloc_qty
            wh = warehouses.get(matched_item.warehouse_id)
            proposed_allocations.append({
                "request_id": req.id,
                "request_code": req.request_code,
                "priority": req.priority,
                "incident_location": req.incident_location,
                "inventory_item_id": matched_item.id,
                "product_id": matched_item.product_id,
                "product_name": matched_item.product_name,
                "requested_qty": req.quantity,
                "recommended_alloc_qty": alloc_qty,
                "partial_fulfillment": alloc_qty < req.quantity,
                "warehouse_id": matched_item.warehouse_id,
                "warehouse_name": wh.name if wh else "Warehouse",
                "warehouse_city": wh.city if wh else "",
                "non_negative_verified": True,
            })

    recommendations = []
    for alloc in proposed_allocations[:4]:
        suffix = " (PARTIAL - replenishment needed)" if alloc["partial_fulfillment"] else ""
        recommendations.append(
            f"Allocate {alloc['recommended_alloc_qty']} of {alloc['product_name']} from {alloc['warehouse_name']} "
            f"to {alloc['request_code']} ({alloc['priority']}){suffix}."
        )
    if shortages:
        recommendations.append(f"Replenish {len(shortages)} low/critical inventory SKU(s) to prevent stockout.")

    output = AgentOutput(
        agent_id="supply_agent",
        agent_name="Supply Management Agent",
        role="Inventory Auditing & Non-Negative Allocation",
        status="WARNING" if any(s["stock_status"] in ("CRITICAL_SHORTAGE", "OUT_OF_STOCK") for s in shortages) else "COMPLETED",
        workload_pct=min(94, 30 + len(pending_requests) * 10 + len(shortages) * 5),
        analysis_summary=(
            f"Audited {len(items)} inventory SKUs ({total_available:,} total units available). "
            f"Detected {len(shortages)} shortage alert(s) and prepared {len(proposed_allocations)} non-negative allocation plan(s)."
        ),
        recommendations=recommendations or ["All warehouse stock levels are sufficient for current requests."],
        metrics={
            "total_skus": len(items),
            "total_available_units": total_available,
            "shortage_count": len(shortages),
            "proposed_allocations_count": len(proposed_allocations),
        },
        alerts=[
            f"{s['stock_status']}: {s['product_name']} at {s['warehouse_name']} ({s['available_quantity']}/{s['required_quantity']})"
            for s in shortages[:5]
        ],
        data_sources=["WAREHOUSE_INVENTORY_DB"],
    )

    return {
        "output": output.to_dict(),
        "shortages": shortages,
        "proposed_allocations": proposed_allocations,
    }
