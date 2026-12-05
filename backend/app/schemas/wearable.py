from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import ConnectionState


class WearableDemoSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    demo_name: str
    connection_state: ConnectionState
    battery_percent: int = Field(ge=0, le=100)
    is_simulated: bool


class WearableDemoResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    wearable: WearableDemoSchema
    is_simulated: bool
