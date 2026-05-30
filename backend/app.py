from flask import Flask, jsonify, request
from flask_cors import CORS
import os
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

# Configuration
app.config['JSON_SORT_KEYS'] = False

# Routes
@app.route('/', methods=['GET'])
def home():
    """Welcome endpoint"""
    return jsonify({
        'status': 'success',
        'message': 'Stock Price Predictor API is running!',
        'version': '1.0.0'
    }), 200

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'Stock Price Predictor Backend'
    }), 200

@app.route('/api/stocks', methods=['GET'])
def get_stocks():
    """Get list of available stocks - placeholder"""
    return jsonify({
        'status': 'success',
        'data': []
    }), 200

@app.route('/api/predict', methods=['POST'])
def predict_stock():
    """Predict stock price - placeholder"""
    data = request.get_json()
    return jsonify({
        'status': 'success',
        'prediction': None
    }), 200

if __name__ == '__main__':
    port = os.getenv('FLASK_PORT', 5000)
    app.run(debug=True, host='0.0.0.0', port=port)
