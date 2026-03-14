import requests
import time
import random

API_URL = "http://127.0.0.1:5000/update"

def simulate():
    print("Starting Traffic Simulation...")
    while True:
        # Simulate varying traffic
        data = {
            "lat": 12.9083,
            "lng": 80.1519,
            "heavy": random.randint(0, 1) if random.random() > 0.7 else 0,
            "car": random.randint(0, 3),
            "bike": random.randint(0, 5)
        }
        
        try:
            requests.post(API_URL, json=data)
            print(f"Sent: {data}")
        except Exception as e:
            print(f"Error: {e}. Is backend.py running?")
            
        time.sleep(3)

if __name__ == "__main__":
    simulate()
