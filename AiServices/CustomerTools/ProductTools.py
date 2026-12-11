import os
import requests
from langchain.tools import tool
from context import token_storage
from dotenv import load_dotenv

load_dotenv()
BACKEND_URL = os.getenv("Backend_Host_url")

@tool
def find_product_by_id(product_id: int):
    """ 
    Retrieve complete details of a specific product
    using its unique product ID.

    Use when the customer provides a product ID
    or asks for details of a specific product.

    Returns product information if found.
    Returns an appropriate not-found response otherwise.
    """
    saved_token = token_storage.get()
    res = requests.get(
        f"{BACKEND_URL}/api/v1/products/{product_id}",
        headers={"Authorization": saved_token},
    )
    return res.json()


@tool
def find_products_by_category(
    category: str,
    page: int = 0
):
    """
    Search products belonging to a specific category.

    Use when the customer asks for products from
    a particular category.

    Args:
        category: Product category name.
        page: Zero-based page number.
        size: Number of products per page.

    Returns matching products with pagination details.
    """
    saved_token = token_storage.get()
    res = requests.get(
            f"{BACKEND_URL}/api/v1/products/category/{category}/{page}",
            headers={"Authorization": saved_token},
        )
    return res.json()


@tool
def find_products_by_name(
    name: str,
    page: int = 0,
    size: int = 10
):
    """
    Search products by their name or keywords.

    Use when the customer mentions a specific
    product name or wants to find a particular item.

    Args:
        name: Product name or search keywords.
        page: Zero-based page number.
        size: Number of products per page.

    Returns matching products with pagination details.
    """
    saved_token = token_storage.get()
    res = requests.get(
                f"{BACKEND_URL}/api/v1/products/search",
                params={
                    "keyword":name,
                    "page" :page
                },
                headers={"Authorization": saved_token},
            )
    return res.json()


@tool
def find_products_by_price_range(
    category: str,
    min_price: float,
    max_price: float,
    page: int = 0,
   
    lowtohigh: bool = True
):
    """
    Find products within a specified price range
    and category.

    Use when a customer asks for products within
    a particular budget in a given category.

    Args:
        category: Product category.
        min_price: Minimum acceptable price.
        max_price: Maximum acceptable price.
        page: Zero-based page number.
        size: Number of products per page.

    Returns matching products with pagination details.
    """
    if min_price < 0 or max_price < min_price:
        return "Invalid price range."
    saved_token = token_storage.get()
    res = requests.get(
                   f"{BACKEND_URL}/api/v1/products/filter",
                   params={
                       "keyword":category,
                       "min":min,
                       "max":max,
                       "lowtohigh":lowtohigh,
                       "page":page
                       
                   },
                   headers={"Authorization": saved_token},
               )
    return res.json()
