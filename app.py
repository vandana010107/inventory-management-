from flask import Flask, render_template, request, redirect, url_for, session, flash, jsonify
from datetime import datetime

app = Flask(__name__)
app.secret_key = "your_secret_key"

# ---------------------------
# In-memory data stores
# ---------------------------
users = []  # [{'username','email','password','role'}]
login_history = []  # [{'username','email','role','login_time','logout_time'}]
items = []  # [{'id','name','quantity','added_on'}]
suppliers = []  # [{'id','item','quantity','name','category','email','phone'}]
warranties = []  # [{'item','quantity','purchaseDate','warrantyPeriod','expiryDate','status'}]

# ---------------------------
# Authentication Routes
# ---------------------------
@app.route('/')
def home():
    if 'user_email' in session:
        return redirect(url_for('index'))
    return redirect(url_for('login'))

@app.route('/signup', methods=['GET','POST'])
def signup():
    if request.method == 'POST':
        username = request.form.get('username')
        email = request.form.get('email')
        password = request.form.get('password')
        role = request.form.get('role')

        for user in users:
            if user['email'] == email:
                flash("Email already registered. Please login.")
                return redirect(url_for('signup'))

        users.append({'username': username, 'email': email, 'password': password, 'role': role})
        flash("Signup successful! Please login.")
        return redirect(url_for('login'))

    return render_template('signup.html')

@app.route('/login', methods=['GET','POST'])
def login():
    if request.method == 'POST':
        email = request.form.get('email')
        password = request.form.get('password')
        role = request.form.get('role')

        for user in users:
            if user['email'] == email and user['password'] == password and user['role'] == role:
                session['user_email'] = email
                session['username'] = user['username']
                session['role'] = user['role']

                login_history.append({
                    'username': user['username'],
                    'email': email,
                    'role': role,
                    'login_time': datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                    'logout_time': ''
                })

                return redirect(url_for('index'))

        flash("Invalid email, password, or role")
        return redirect(url_for('login'))

    return render_template('login.html')

@app.route('/logout')
def logout():
    for record in reversed(login_history):
        if record['email'] == session.get('user_email') and record['logout_time'] == '':
            record['logout_time'] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            break
    session.clear()
    return redirect(url_for('login'))

# ---------------------------
# Protected Pages
# ---------------------------
@app.route('/index')
def index():
    if 'user_email' not in session:
        return redirect(url_for('login'))
    return render_template('index.html', username=session.get('username'), role=session.get('role'))

@app.route('/inventory')
def inventory():
    if 'user_email' not in session:
        return redirect(url_for('login'))
    return render_template('inventory.html')

@app.route('/suppliers')
def suppliers_page():
    if 'user_email' not in session:
        return redirect(url_for('login'))
    return render_template('suppliers.html')

@app.route('/warranty')
def warranty():
    if 'user_email' not in session:
        return redirect(url_for('login'))
    return render_template('warranty.html')

@app.route('/users')
def users_page():
    if 'user_email' not in session:
        return redirect(url_for('login'))
    return render_template('users.html', login_history=login_history)

@app.route('/users/clear', methods=['POST'])
def clear_users_history():
    global login_history
    login_history = []
    return jsonify({'message': 'History cleared'}), 200

# ---------------------------
# API Routes
# ---------------------------
@app.route('/api/items', methods=['GET'])
def get_items():
    return jsonify(items)

@app.route('/api/items', methods=['POST'])
def add_item():
    data = request.get_json()
    name = data.get('name')
    quantity = data.get('quantity')
    if not name or quantity is None:
        return jsonify({'error': 'Invalid input'}), 400
    new_item = {'id': len(items)+1, 'name': name, 'quantity': quantity, 'added_on': datetime.now().strftime("%Y-%m-%d %H:%M:%S")}
    items.append(new_item)
    return jsonify(new_item), 201

@app.route('/api/items/<int:item_id>', methods=['DELETE'])
def delete_item(item_id):
    global items, suppliers, warranties

    item_to_delete = next((item for item in items if item['id'] == item_id), None)
    if not item_to_delete:
        return jsonify({'error': 'Item not found'}), 404

    item_name = item_to_delete['name']

    items = [item for item in items if item['id'] != item_id]
    suppliers = [s for s in suppliers if s['item'] != item_name]
    warranties = [w for w in warranties if w['item'] != item_name]

    return jsonify({'message': f'Item "{item_name}" and related suppliers/warranties deleted'}), 200

@app.route('/api/items/clear', methods=['POST'])
def clear_inventory_and_related():
    global items, suppliers, warranties
    items = []
    suppliers = []
    warranties = []
    return jsonify({'message': 'All inventory items and related suppliers/warranties cleared'}), 200

@app.route('/api/suppliers', methods=['GET'])
def get_suppliers_api():
    return jsonify(suppliers)

@app.route('/api/suppliers', methods=['POST'])
def add_supplier():
    data = request.get_json()
    if not all([data.get('item'), data.get('quantity'), data.get('name'), data.get('category'), data.get('email'), data.get('phone')]):
        return jsonify({'error': 'Invalid input'}), 400
    new_supplier = {'id': len(suppliers)+1, **data}
    suppliers.append(new_supplier)
    return jsonify(new_supplier), 201

@app.route('/api/suppliers/<int:supplier_id>', methods=['DELETE'])
def delete_supplier(supplier_id):
    global suppliers
    suppliers = [s for s in suppliers if s['id'] != supplier_id]
    return jsonify({'message': 'Supplier deleted'}), 200

@app.route('/api/warranties', methods=['GET'])
def get_warranties():
    return jsonify(warranties)

@app.route('/api/warranties', methods=['POST'])
def add_warranty():
    data = request.get_json()
    warranties.append(data)
    return jsonify(data), 201

if __name__ == "__main__":
    app.run(debug=True)
