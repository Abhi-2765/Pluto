from fastapi import FastAPI

app = FastAPI()

@app.get("/")
async def main():
    return {"message": "Pluto is up and running!!!"}