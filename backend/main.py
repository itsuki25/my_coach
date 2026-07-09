from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine
from models import Base
from seed import seed
from routers import exercises, sets, menu, goal, bodylog, recovery, progress, calendar, recommend, substitute

Base.metadata.create_all(bind=engine)
seed()

app = FastAPI(title="MyCoach API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(exercises.router)
app.include_router(sets.router)
app.include_router(menu.router)
app.include_router(goal.router)
app.include_router(bodylog.router)
app.include_router(recovery.router)
app.include_router(progress.router)
app.include_router(calendar.router)
app.include_router(recommend.router)
app.include_router(substitute.router)


@app.get("/")
def root():
    return {"status": "ok", "app": "MyCoach"}
