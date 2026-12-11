import os
import requests
from langchain.tools import tool
from context import token_storage
from dotenv import load_dotenv

load_dotenv()
BACKEND_URL = os.getenv("Backend_Host_url")

@tool
def place_order():
    """Place an order for all items in the customer's cart."""
    saved_token = token_storage.get()
    res = requests.post(
            f"{BACKEND_URL}/api/v1/order/placeOrder",
            headers={"Authorization": saved_token},
        )
    return res.json()


@tool
def place_direct_order(price : int , product_id: int, quantity: int = 1 ):
    """Place an order for a specific product without using the cart."""
    saved_token = token_storage.get()
    json = {
        "products":[
            {
                "id":product_id,
                "quantity":quantity
            }
            ],
        "totalAmount":price
    }
   
    res = requests.post(
            f"{BACKEND_URL}/api/v1/order/getCart",
            headers={"Authorization": saved_token},
            json = json 
        )
    return res.json()


@tool
def order_history():
    """Retrieve the authenticated customer's complete order history."""
    
    saved_token = token_storage.get()
    res = requests.get(
            f"{BACKEND_URL}/api/v1/order/orderHistory",
            headers={"Authorization": saved_token},
        )
    return res.json()


@tool
def get_order_detail(order_id: int):
    """Retrieve complete details of a specific customer order."""
    saved_token = token_storage.get()
    res = requests.get(
            f"{BACKEND_URL}/api/v1/order/getOrderDetails/{order_id}",
            headers={"Authorization": saved_token},
        )
    return res.json()
