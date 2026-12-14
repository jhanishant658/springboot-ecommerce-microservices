from contextlib import asynccontextmanager
import json
from fastapi import FastAPI, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from langchain_core.messages import ToolMessage, HumanMessage
from ingest import sync_products
from context import token_storage
from agents.customerAgent import agent

@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        sync_products()
    except Exception as e:
        print(f"Initial product sync failed: {e}")
    yield
app = FastAPI(lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # production me apne frontend ki URL daal dena
    allow_methods=["*"],
    allow_headers=["*"],
)

# Jis tool ka naam yahan hai uska result card banega, baaki sab text me jayega
CARD = {
    "find_product_by_id": "products",
    "find_products_by_category": "products",
    "find_products_by_name": "products",
    "find_products_by_price_range": "products",
    "intent_based_searching" :"products",
    "getCart": "cart",
    "order_history": "orders",
    "get_order_detail": "order_detail",
    "getBalance": "wallet",
    "getTransactionHistory": "payments",
}


class Chat(BaseModel):
    message: str
    thread_id: str = "default"


@app.post("/chat")
def chat(body: Chat, authorization: str = Header(...)):
    token_storage.set(authorization)  # frontend ka "Bearer <jwt>"

    res = agent.invoke(
        {"messages": [{"role": "user", "content": body.message}]},
        config={"configurable": {"thread_id": body.thread_id}},
    )
    msgs = res["messages"]

    # sirf is turn ke tool calls (pichli baatchit ke nahi)
    start = max(i for i, m in enumerate(msgs) if isinstance(m, HumanMessage)) + 1

    cards, used = [], []
    for m in msgs[start:]:
        if isinstance(m, ToolMessage):
            used.append(m.name)
            if m.name in CARD:
                try:
                    cards.append({"type": CARD[m.name], "data": json.loads(m.content)})
                except Exception:
                    pass  # tool ne JSON nahi diya to card skip, text phir bhi jayega

    return {"reply": msgs[-1].content, "cards": cards, "tools_used": used}