import os
import requests
import json
from dotenv import load_dotenv
from langchain_chroma import Chroma
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_core.documents import Document
from langchain_community.embeddings.fastembed import FastEmbedEmbeddings



load_dotenv()
BACKEND_URL = os.getenv("Backend_Host_url")
embeddings = FastEmbedEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)
vector_store = Chroma(
    collection_name="products",
    embedding_function=embeddings,
    persist_directory="./chroma_db"
)
def sync_products():
    # 1. Spring Boot DB se saare products laana
    res = requests.get(f"{BACKEND_URL}/api/v1/products/getAllForLLM")
    op = res.json()
    
    products = []
    ids = []
    for product in op:
        content = f"Name: {product.get('title', '')}. Description: {product.get('description', '')}. Category: {product.get('category', '')}"

        doc = Document(
            page_content=content,
            metadata={
                "product_id": product.get("id"),
                "title": product.get("title"),
                "price": product.get("price"),
                "category": product.get("category") ,
                "full_product": json.dumps(product)
            }
        )
        products.append(doc)
        ids.append(str(product.get("id")))

    # 2. Vector DB (Chroma) mein save karna
    vector_store.add_documents(documents=products, ids=ids)
    print(f"Success! {len(products)} products Vector DB mein save ho gaye.")

if __name__ == "__main__":
    sync_products()

