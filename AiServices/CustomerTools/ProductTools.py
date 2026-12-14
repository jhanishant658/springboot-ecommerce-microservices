import os
import json
import requests

from langchain.tools import tool

from dotenv import load_dotenv

load_dotenv()
BACKEND_URL = os.getenv("Backend_Host_url")
from ingest import vector_store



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
   
    res = requests.get(
        f"{BACKEND_URL}/api/v1/products/{product_id}",
        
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
    docs = vector_store.similarity_search(category, k=1)
    
    # List se exact category string nikalein; agar match na mile toh original use karein
    resolved_category = docs[0].metadata.get("category") if docs else category
   
    res = requests.get(
            f"{BACKEND_URL}/api/v1/products/category/{resolved_category}/{page}",
            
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
   
    res = requests.get(
                f"{BACKEND_URL}/api/v1/products/search",
                params={
                    "keyword":name,
                    "page" :page
                },
                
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
   
    res = requests.get(
                   f"{BACKEND_URL}/api/v1/products/filter",
                   params={
                       "keyword":category,
                       "min":min_price,
                       "max":max_price,
                       "lowtohigh":lowtohigh,
                       "page":page
                       
                   },
                   
               )
    return res.json()

@tool()
def intent_based_searching(user_query: str):
    """
    Search products based on user's intent, mood, use-case, or vague description
    (e.g., 'gift for mom', 'something for summer running', 'office setup').
    """
    retriever = vector_store.as_retriever(search_kwargs={"k": 5},
                                          search_type="mmr")
    docs = retriever.invoke(user_query)
    results = []
    for doc in docs:
      raw = doc.metadata.get("full_product")
      if raw:
        p = json.loads(raw) if isinstance(raw, str) else raw
            
        results.append({
          "id": p.get("id"),
          "name": p.get("title"),
          "price": p.get("price"),
          "category": p.get("category"),
          "description": str(p.get("description", ""))[
              :100
          ],  # Short description
      })
        
    return results
   
  
    
        
    
    
     