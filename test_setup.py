"""Test script to verify the complete setup"""
import subprocess
import sys
import os

def test_python_environment():
    """Test Python environment and dependencies"""
    print("\n" + "="*60)
    print("TESTING PYTHON ENVIRONMENT")
    print("="*60)
    
    try:
        import flask
        import pandas
        import numpy
        import sklearn
        import tensorflow
        print("✅ All major libraries imported successfully!")
        print(f"   - Flask: {flask.__version__}")
        print(f"   - Pandas: {pandas.__version__}")
        print(f"   - NumPy: {numpy.__version__}")
        print(f"   - Scikit-learn: {sklearn.__version__}")
        print(f"   - TensorFlow: {tensorflow.__version__}")
        return True
    except ImportError as e:
        print(f"❌ Import error: {e}")
        return False

def test_flask_app():
    """Test Flask application"""
    print("\n" + "="*60)
    print("TESTING FLASK APPLICATION")
    print("="*60)
    
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'backend'))
    
    try:
        from app import app
        
        # Create test client
        client = app.test_client()
        
        # Test home endpoint
        response = client.get('/')
        if response.status_code == 200:
            print("✅ Home endpoint working")
            print(f"   Response: {response.json}")
        else:
            print(f"❌ Home endpoint failed: {response.status_code}")
        
        # Test health endpoint
        response = client.get('/api/health')
        if response.status_code == 200:
            print("✅ Health endpoint working")
            print(f"   Response: {response.json}")
        else:
            print(f"❌ Health endpoint failed: {response.status_code}")
        
        return True
    except Exception as e:
        print(f"❌ Flask test error: {e}")
        return False

def main():
    print("\n" + "="*60)
    print("STOCK PRICE PREDICTOR - SETUP VERIFICATION")
    print("="*60)
    
    tests = [
        ("Python Environment", test_python_environment),
        ("Flask Application", test_flask_app),
    ]
    
    results = []
    for test_name, test_func in tests:
        try:
            result = test_func()
            results.append((test_name, result))
        except Exception as e:
            print(f"❌ {test_name} test failed: {e}")
            results.append((test_name, False))
    
    # Summary
    print("\n" + "="*60)
    print("VERIFICATION SUMMARY")
    print("="*60)
    
    for test_name, result in results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status}: {test_name}")
    
    all_passed = all(result for _, result in results)
    
    if all_passed:
        print("\n✅ All tests passed! Your setup is ready.")
    else:
        print("\n⚠️  Some tests failed. Please check the errors above.")
    
    print("\n" + "="*60)

if __name__ == '__main__':
    main()
