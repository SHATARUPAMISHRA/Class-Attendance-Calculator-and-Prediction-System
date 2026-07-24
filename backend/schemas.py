from pydantic import BaseModel
from decimal import Decimal

class CourseCreate(BaseModel):
    user_id: int
    course_name: str
    target_percentage: Decimal = 75.00

class CourseResponse(BaseModel):
    course_id: int
    user_id: int
    course_name: str
    target_percentage: Decimal
    total_classes: int
    attended_classes: int

    class Config:
        from_attributes = True
from enum import Enum
from datetime import date

class AttendanceStatus(str, Enum):
    present = "present"
    absent = "absent"

class AttendanceCreate(BaseModel):
    status: AttendanceStatus
    class_date: date = None
class CourseStats(BaseModel):
    course_id: int
    course_name: str
    target_percentage: Decimal
    total_classes: int
    attended_classes: int
    current_percentage: float
    can_miss: int
    must_attend: int
    status: str
class UserLogin(BaseModel):
    name: str
    password: str

class UserRegister(BaseModel):
    name: str
    password: str

class UserResponse(BaseModel):
    user_id: int
    name: str

    class Config:
        from_attributes = True
