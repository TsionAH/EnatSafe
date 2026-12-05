"""Process-local demo service singletons shared by API routers."""

from app.repositories.demo_repository import DemoRepository
from app.repositories.emergency_repository import EmergencyRepository
from app.services.demo_service import DemoService
from app.services.emergency_service import EmergencyService

demo_repository = DemoRepository()
demo_service = DemoService(demo_repository)
emergency_service = EmergencyService(EmergencyRepository())
