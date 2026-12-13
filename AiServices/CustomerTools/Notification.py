import os
import requests
from langchain.tools import tool
from context import token_storage
from dotenv import load_dotenv

load_dotenv()
BACKEND_URL = os.getenv("Backend_Host_url")

@tool
def get_notification():
    """this function will help you to get all the notification you have to give the summary of all notification"""
    saved_token = token_storage.get()
    res = requests.get(
                f"{BACKEND_URL}/api/v1/notifications/users",
                headers={"Authorization": saved_token},
            )
    return res 
    
@tool
def delete_notification():
    """this function will help you to delete the notification delete the notification when user asks you to delete """
    saved_token = token_storage.get()
    res = requests.delete(
                    f"{BACKEND_URL}/api/v1/notifications/users",
                    headers={"Authorization": saved_token},
                )
    return res 