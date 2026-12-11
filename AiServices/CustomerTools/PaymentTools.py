import os
import requests
from langchain.tools import tool
from context import token_storage
from dotenv import load_dotenv

load_dotenv()
BACKEND_URL = os.getenv("Backend_Host_url")
@tool
def getBalance():
    """This function will helps you to fetch the balance of user"""
    saved_token = token_storage.get()
    res = requests.get(
                f"{BACKEND_URL}/api/v1/wallets",
                headers={"Authorization": saved_token},
            )
    return res.json()
    
    
def topUp(amount:int):
    """this function will helps you to top up the balance of user , user will give you the amount that you will do top up"""
    saved_token = token_storage.get()
    topUpReq = {"amount": amount}
    res = requests.post(
                f"{BACKEND_URL}/api/v1/wallets/top-up",
                headers={"Authorization": saved_token},
                json = topUpReq
            )
    return res.json()


def getTransactionHistory():
    """this function will helps you to get all the transaction history"""
    saved_token = token_storage.get()
    res = requests.get(
                f"{BACKEND_URL}/api/v1/payments/users",
                headers={"Authorization": saved_token},
            )
    return res.json()
    