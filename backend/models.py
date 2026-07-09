from sqlalchemy import Column, Integer, String, DECIMAL, Date, Enum, TIMESTAMP, ForeignKey
from sqlalchemy.sql import func
from database import Base

class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100))
    email = Column(String(150), unique=True)
    password_hash = Column(String(255))
    created_at = Column(TIMESTAMP, server_default=func.now())


class Course(Base):
    __tablename__ = "courses"

    course_id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.user_id"))
    course_name = Column(String(100))
    target_percentage = Column(DECIMAL(5, 2), default=75.00)
    total_classes = Column(Integer, default=0)
    attended_classes = Column(Integer, default=0)
    created_at = Column(TIMESTAMP, server_default=func.now())


class AttendanceLog(Base):
    __tablename__ = "attendance_log"

    log_id = Column(Integer, primary_key=True, index=True)
    course_id = Column(Integer, ForeignKey("courses.course_id"))
    class_date = Column(Date)
    status = Column(Enum("present", "absent"), nullable=False)
    created_at = Column(TIMESTAMP, server_default=func.now())
