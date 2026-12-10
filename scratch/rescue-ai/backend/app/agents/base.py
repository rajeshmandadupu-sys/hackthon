from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List


@dataclass
class AgentOutput:
    agent_id: str
    agent_name: str
    role: str
    status: str  # ONLINE | EXECUTING | COMPLETED | WARNING
    workload_pct: int
    analysis_summary: str
    recommendations: List[str] = field(default_factory=list)
    metrics: Dict[str, Any] = field(default_factory=dict)
    alerts: List[str] = field(default_factory=list)
    data_sources: List[str] = field(default_factory=list)
    executed_at: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)
