from langchain.tools import tool

@tool
def addToCart(product_id : int , quantity:int , price:int):
    """This fuction helps you to add the product in the cart it takes three things as a input product_id , quantity and price"""
    pass
@tool
def getCart():
    """This function helps you to get the cart of user"""

