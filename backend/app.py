from fastapi import FastAPI, Depends ,HTTPException
from passlib.context import CryptContext
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List
from db import engine, get_db, Base
import models
import schemas

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Class Attendance Calculator and Prediction System",
    description="Track attendance, calculate percentages, and never miss your target.",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
@app.get("/")
def read_root():
    return {"message": "Class Attendance Calculator and Prediction System API is running!"}

@app.post("/courses", response_model=schemas.CourseResponse)
def create_course(course: schemas.CourseCreate, db: Session = Depends(get_db)):
    new_course = models.Course(
        user_id=course.user_id,
        course_name=course.course_name,
        target_percentage=course.target_percentage
    )
    db.add(new_course)
    db.commit()
    db.refresh(new_course)
    return new_course

@app.get("/courses", response_model=List[schemas.CourseResponse])
def get_courses(db: Session = Depends(get_db)):
    courses = db.query(models.Course).all()
    return courses
from fastapi import HTTPException

@app.get("/courses/{course_id}", response_model=schemas.CourseResponse)
def get_course(course_id: int, db: Session = Depends(get_db)):
    course = db.query(models.Course).filter(models.Course.course_id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course
@app.post("/courses/{course_id}/attendance", response_model=schemas.CourseResponse)
def log_attendance(course_id: int, attendance: schemas.AttendanceCreate, db: Session = Depends(get_db)):
    course = db.query(models.Course).filter(models.Course.course_id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    log_date = attendance.class_date if attendance.class_date else date.today()

    new_log = models.AttendanceLog(
        course_id=course_id,
        class_date=log_date,
        status=attendance.status.value
    )
    db.add(new_log)

    course.total_classes += 1
    if attendance.status == schemas.AttendanceStatus.present:
        course.attended_classes += 1

    db.commit()
    db.refresh(course)
    return course
import math

@app.get("/courses/{course_id}/stats", response_model=schemas.CourseStats)
def get_course_stats(course_id: int, db: Session = Depends(get_db)):
    course = db.query(models.Course).filter(models.Course.course_id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    total = course.total_classes
    attended = course.attended_classes
    target = float(course.target_percentage)

    if total == 0:
        current_percentage = 0.0
    else:
        current_percentage = round((attended / total) * 100, 2)

    # How many more classes can be missed and still hit target
    if target > 0:
        max_total_allowed = attended / (target / 100)
        can_miss = max(0, math.floor(max_total_allowed - total))
    else:
        can_miss = 0

    # How many must be attended in a row to recover, if below target
    if current_percentage < target:
        numerator = (target / 100 * total) - attended
        denominator = 1 - (target / 100)
        must_attend = max(0, math.ceil(numerator / denominator)) if denominator > 0 else 0
    else:
        must_attend = 0

    # Simple status flag for warnings
    if current_percentage < target:
        status = "below_target"
    elif can_miss == 0:
        status = "at_risk"
    else:
        status = "safe"

    return schemas.CourseStats(
        course_id=course.course_id,
        course_name=course.course_name,
        target_percentage=course.target_percentage,
        total_classes=total,
        attended_classes=attended,
        current_percentage=current_percentage,
        can_miss=can_miss,
        must_attend=must_attend,
        status=status
    )
@app.delete("/courses/{course_id}")
def delete_course(course_id: int, db: Session = Depends(get_db)):
    course = db.query(models.Course).filter(models.Course.course_id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    db.delete(course)
    db.commit()
    return {"message": "Course deleted successfully"}
@app.post("/auth/register", response_model=schemas.UserResponse)
def register(user: schemas.UserRegister, db: Session = Depends(get_db)):
    existing = db.query(models.User).filter(models.User.name == user.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="That name is already taken")

    hashed_password = pwd_context.hash(user.password)
    new_user = models.User(
        name=user.name,
        email=f"{user.name.lower().replace(' ', '_')}@local.attendance",
        password_hash=hashed_password
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.post("/auth/login", response_model=schemas.UserResponse)
def login(user: schemas.UserLogin, db: Session = Depends(get_db)):
    existing_user = db.query(models.User).filter(models.User.name == user.name).first()
    if not existing_user or not pwd_context.verify(user.password, existing_user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect name or password")
    return existing_user
@app.get("/users/{user_id}/attendance-calendar")
def get_attendance_calendar(user_id: int, db: Session = Depends(get_db)):
    logs = (
        db.query(models.AttendanceLog)
        .join(models.Course, models.AttendanceLog.course_id == models.Course.course_id)
        .filter(models.Course.user_id == user_id)
        .all()
    )
    return [{"date": log.class_date.isoformat(), "status": log.status} for log in logs]
