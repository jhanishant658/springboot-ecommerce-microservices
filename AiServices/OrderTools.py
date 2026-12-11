
from langchain.tools import tool

@tool
def place_order():
    """Place an order for all items in the customer's cart."""
    pass


@tool
def place_direct_order(product_id: int, quantity: int = 1):
    """Place an order for a specific product without using the cart."""
    pass


@tool
def order_history():
    """Retrieve the authenticated customer's complete order history."""
    pass


@tool
def get_order_detail(order_id: int):
    """Retrieve complete details of a specific customer order."""
    pass
