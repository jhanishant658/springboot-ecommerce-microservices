import os
import requests
from langchain.tools import tool
from context import token_storage
from dotenv import load_dotenv

load_dotenv()
BACKEND_URL = os.getenv("Backend_Host_url")
@tool
def addToCart(product_id : int , quantity:int , price:int):
    """This fuction helps you to add the product in the cart it takes three things as a input product_id , quantity and price"""
    saved_token = token_storage.get()
    product = {
        "id" : product_id,
        "quantity":quantity,
        "price":price
    }
    res = requests.post(
            f"{BACKEND_URL}/api/v1/cart/addProduct",
            json= product,
            headers={"Authorization": saved_token},
            
        )
    return res.json()
@tool
def getCart():
    """This function helps you to get the cart of user"""
    saved_token = token_storage.get()
    res = requests.post(
            f"{BACKEND_URL}/api/v1/cart/getCart",
            headers={"Authorization": saved_token},
        )
    return res.json()

