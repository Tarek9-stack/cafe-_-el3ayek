"""
Cafe Management System
-----------------------
Desktop app built with Python, Tkinter and SQLite.
Run:  python cafe_system.py

Default accounts (change them after the first run):
    admin   / admin123   -> full access (menu + reports + orders)
    cashier / 1234       -> orders only
"""

import sqlite3
import hashlib
import datetime
import tkinter as tk
from tkinter import ttk, messagebox

DB_FILE = "cafe.db"
TAX_RATE = 0.14  # 14% tax, change it if your cafe uses another rate


def hash_pw(password):
    return hashlib.sha256(password.encode()).hexdigest()


def db():
    con = sqlite3.connect(DB_FILE)
    con.row_factory = sqlite3.Row
    return con


def init_db():
    con = db()
    con.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL CHECK (role IN ('admin', 'cashier'))
        );
        CREATE TABLE IF NOT EXISTS items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            category TEXT NOT NULL,
            price REAL NOT NULL,
            stock INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            table_no INTEGER NOT NULL,
            cashier TEXT NOT NULL,
            created_at TEXT NOT NULL,
            subtotal REAL NOT NULL,
            tax REAL NOT NULL,
            total REAL NOT NULL
        );
        CREATE TABLE IF NOT EXISTS order_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            item_name TEXT NOT NULL,
            price REAL NOT NULL,
            qty INTEGER NOT NULL,
            FOREIGN KEY (order_id) REFERENCES orders(id)
        );
    """)

    if con.execute("SELECT COUNT(*) FROM users").fetchone()[0] == 0:
        con.execute("INSERT INTO users (username, password_hash, role) VALUES (?,?,?)",
                    ("admin", hash_pw("admin123"), "admin"))
        con.execute("INSERT INTO users (username, password_hash, role) VALUES (?,?,?)",
                    ("cashier", hash_pw("1234"), "cashier"))
        starter = [
            ("Espresso", "Hot Drinks", 10, 100),
            ("Cappuccino", "Hot Drinks", 50, 100),
            ("Turkish Coffee", "Hot Drinks", 30, 100),
            ("Tea", "Hot Drinks", 20, 100),
            ("Iced Latte", "Cold Drinks", 60, 80),
            ("Orange Juice", "Cold Drinks", 45, 50),
            ("Cheesecake", "Desserts", 70, 20),
            ("Chocolate Cake", "Desserts", 65, 20),
            ("Club Sandwich", "Food", 85, 30),
        ]
        con.executemany("INSERT INTO items (name, category, price, stock) VALUES (?,?,?,?)", starter)
    con.commit()
    con.close()

def show_login():
    result = {}
    win = tk.Tk()
    win.title("Cafe System - Login")
    win.geometry("300x190")
    win.resizable(False, False)

    ttk.Label(win, text="Username").pack(pady=(20, 2))
    user_entry = ttk.Entry(win)
    user_entry.pack()
    ttk.Label(win, text="Password").pack(pady=(10, 2))
    pass_entry = ttk.Entry(win, show="*")
    pass_entry.pack()

    def try_login(event=None):
        con = db()
        row = con.execute(
            "SELECT * FROM users WHERE username=? AND password_hash=?",
            (user_entry.get().strip(), hash_pw(pass_entry.get()))
        ).fetchone()
        con.close()
        if row:
            result["user"] = dict(row)
            win.destroy()
        else:
            messagebox.showerror("Login failed", "Wrong username or password")

    ttk.Button(win, text="Login", command=try_login).pack(pady=15)
    win.bind("<Return>", try_login)
    user_entry.focus()
    win.mainloop()
    return result.get("user")

class CafeApp(tk.Tk):
    def __init__(self, user):
        super().__init__()
        self.user = user
        self.title(f"Cafe Management System - {user['username']} ({user['role']})")
        self.geometry("960x580")
        self.cart = {} 



        notebook = ttk.Notebook(self)
        notebook.pack(fill="both", expand=True)

        self.order_tab = ttk.Frame(notebook)
        notebook.add(self.order_tab, text="New Order")
        self.build_order_tab()

        if user["role"] == "admin":
            self.menu_tab = ttk.Frame(notebook)
            notebook.add(self.menu_tab, text="Manage Menu")
            self.build_menu_tab()
            self.report_tab = ttk.Frame(notebook)
            notebook.add(self.report_tab, text="Reports")
            self.build_report_tab()

        self.load_menu()

    def build_order_tab(self):
        left = ttk.LabelFrame(self.order_tab, text="Menu")
        left.pack(side="left", fill="both", expand=True, padx=8, pady=8)

        self.menu_tree = ttk.Treeview(left, columns=("name", "cat", "price", "stock"),
                                      show="headings", height=16)
        for col, title, width in [("name", "Item", 160), ("cat", "Category", 100),
                                  ("price", "Price", 60), ("stock", "Stock", 60)]:
            self.menu_tree.heading(col, text=title)
            self.menu_tree.column(col, width=width)
        self.menu_tree.pack(fill="both", expand=True)

        bar = ttk.Frame(left)
        bar.pack(fill="x", pady=6)
        ttk.Label(bar, text="Qty:").pack(side="left")
        self.qty_var = tk.IntVar(value=1)
        ttk.Spinbox(bar, from_=1, to=20, width=4, textvariable=self.qty_var).pack(side="left", padx=4)
        ttk.Button(bar, text="Add to order", command=self.add_to_cart).pack(side="left", padx=4)

        right = ttk.LabelFrame(self.order_tab, text="Current Order")
        right.pack(side="right", fill="both", expand=True, padx=8, pady=8)

        table_row = ttk.Frame(right)
        table_row.pack(fill="x", pady=4)
        ttk.Label(table_row, text="Table No:").pack(side="left")
        self.table_var = tk.StringVar()
        ttk.Entry(table_row, textvariable=self.table_var, width=6).pack(side="left", padx=4)

        self.cart_tree = ttk.Treeview(right, columns=("name", "qty", "price", "line"),
                                      show="headings", height=12)
        for col, title, width in [("name", "Item", 150), ("qty", "Qty", 40),
                                  ("price", "Price", 60), ("line", "Total", 70)]:
            self.cart_tree.heading(col, text=title)
            self.cart_tree.column(col, width=width)
        self.cart_tree.pack(fill="both", expand=True)

        self.totals_label = ttk.Label(right, text="Subtotal: 0.00   Tax: 0.00   Total: 0.00",
                                      font=("Arial", 11, "bold"))
        self.totals_label.pack(pady=6)

        btns = ttk.Frame(right)
        btns.pack(fill="x")
        ttk.Button(btns, text="Remove selected", command=self.remove_from_cart).pack(side="left", padx=4)
        ttk.Button(btns, text="Clear", command=self.clear_cart).pack(side="left", padx=4)
        ttk.Button(btns, text="Checkout", command=self.checkout).pack(side="right", padx=4)

    def load_menu(self):
        self.menu_tree.delete(*self.menu_tree.get_children())
        con = db()
        for r in con.execute("SELECT * FROM items ORDER BY category, name"):
            self.menu_tree.insert("", "end", iid=str(r["id"]),
                                  values=(r["name"], r["category"], f"{r['price']:.2f}", r["stock"]))
        con.close()

    def add_to_cart(self):
        sel = self.menu_tree.selection()
        if not sel:
            messagebox.showwarning("Select item", "Pick an item from the menu first")
            return
        item_id = int(sel[0])
        try:
            qty = int(self.qty_var.get())
        except tk.TclError:
            messagebox.showwarning("Quantity", "Quantity must be a number")
            return
        if qty < 1:
            return

        con = db()
        item = con.execute("SELECT * FROM items WHERE id=?", (item_id,)).fetchone()
        con.close()

        already = self.cart.get(item_id, {}).get("qty", 0)
        if already + qty > item["stock"]:
            messagebox.showwarning("Out of stock", f"Only {item['stock']} left of {item['name']}")
            return

        if item_id in self.cart:
            self.cart[item_id]["qty"] += qty
        else:
            self.cart[item_id] = {"name": item["name"], "price": item["price"], "qty": qty}
        self.refresh_cart()

    def remove_from_cart(self):
        sel = self.cart_tree.selection()
        if sel:
            self.cart.pop(int(sel[0]), None)
            self.refresh_cart()

    def clear_cart(self):
        self.cart.clear()
        self.refresh_cart()

    def calc_totals(self):
        subtotal = sum(i["price"] * i["qty"] for i in self.cart.values())
        tax = round(subtotal * TAX_RATE, 2)
        return subtotal, tax, subtotal + tax

    def refresh_cart(self):
        self.cart_tree.delete(*self.cart_tree.get_children())
        for item_id, i in self.cart.items():
            self.cart_tree.insert("", "end", iid=str(item_id),
                                  values=(i["name"], i["qty"], f"{i['price']:.2f}",
                                          f"{i['price'] * i['qty']:.2f}"))
        s, t, total = self.calc_totals()
        self.totals_label.config(text=f"Subtotal: {s:.2f}   Tax: {t:.2f}   Total: {total:.2f}")

    def checkout(self):
        if not self.cart:
            messagebox.showwarning("Empty order", "Add some items first")
            return
        table = self.table_var.get().strip()
        if not table.isdigit():
            messagebox.showwarning("Table number", "Enter a valid table number")
            return

        subtotal, tax, total = self.calc_totals()
        con = db()
        try:
            # check stock again, someone else may have sold the last piece
            for item_id, i in self.cart.items():
                stock = con.execute("SELECT stock FROM items WHERE id=?", (item_id,)).fetchone()["stock"]
                if stock < i["qty"]:
                    raise ValueError(f"Not enough stock for {i['name']} (left: {stock})")

            now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            cur = con.execute(
                "INSERT INTO orders (table_no, cashier, created_at, subtotal, tax, total) VALUES (?,?,?,?,?,?)",
                (int(table), self.user["username"], now, subtotal, tax, total))
            order_id = cur.lastrowid

            for item_id, i in self.cart.items():
                con.execute("INSERT INTO order_items (order_id, item_name, price, qty) VALUES (?,?,?,?)",
                            (order_id, i["name"], i["price"], i["qty"]))
                con.execute("UPDATE items SET stock = stock - ? WHERE id=?", (i["qty"], item_id))
            con.commit()
        except Exception as e:
            con.rollback()
            messagebox.showerror("Checkout failed", str(e))
            con.close()
            return
        con.close()

        lines = [f"Order #{order_id}   Table {table}", "-" * 30]
        for i in self.cart.values():
            lines.append(f"{i['name']} x{i['qty']}   {i['price'] * i['qty']:.2f}")
        lines += ["-" * 30, f"Subtotal: {subtotal:.2f}", f"Tax: {tax:.2f}", f"TOTAL: {total:.2f}"]
        messagebox.showinfo("Receipt", "\n".join(lines))

        self.cart.clear()
        self.table_var.set("")
        self.refresh_cart()
        self.load_menu()
        if self.user["role"] == "admin":
            self.load_admin_menu()
            self.refresh_report()

    def build_menu_tab(self):
        f = self.menu_tab
        self.admin_tree = ttk.Treeview(f, columns=("name", "cat", "price", "stock"),
                                       show="headings", height=15)
        for col, title, width in [("name", "Item", 220), ("cat", "Category", 140),
                                  ("price", "Price", 80), ("stock", "Stock", 80)]:
            self.admin_tree.heading(col, text=title)
            self.admin_tree.column(col, width=width)
        self.admin_tree.pack(fill="both", expand=True, padx=8, pady=8)
        self.admin_tree.bind("<<TreeviewSelect>>", self.fill_form)

        form = ttk.Frame(f)
        form.pack(fill="x", padx=8, pady=4)
        self.f_name, self.f_cat = tk.StringVar(), tk.StringVar()
        self.f_price, self.f_stock = tk.StringVar(), tk.StringVar()
        for label, var, w in [("Name", self.f_name, 18), ("Category", self.f_cat, 14),
                              ("Price", self.f_price, 8), ("Stock", self.f_stock, 8)]:
            ttk.Label(form, text=label).pack(side="left", padx=(8, 2))
            ttk.Entry(form, textvariable=var, width=w).pack(side="left")

        btns = ttk.Frame(f)
        btns.pack(pady=8)
        ttk.Button(btns, text="Add", command=self.add_item).pack(side="left", padx=4)
        ttk.Button(btns, text="Update selected", command=self.update_item).pack(side="left", padx=4)
        ttk.Button(btns, text="Delete selected", command=self.delete_item).pack(side="left", padx=4)
        self.load_admin_menu()

    def load_admin_menu(self):
        self.admin_tree.delete(*self.admin_tree.get_children())
        con = db()
        for r in con.execute("SELECT * FROM items ORDER BY category, name"):
            self.admin_tree.insert("", "end", iid=str(r["id"]),
                                   values=(r["name"], r["category"], f"{r['price']:.2f}", r["stock"]))
        con.close()

    def fill_form(self, event=None):
        sel = self.admin_tree.selection()
        if sel:
            name, cat, price, stock = self.admin_tree.item(sel[0])["values"]
            self.f_name.set(name)
            self.f_cat.set(cat)
            self.f_price.set(price)
            self.f_stock.set(stock)

    def read_form(self):
        name, cat = self.f_name.get().strip(), self.f_cat.get().strip()
        if not name or not cat:
            messagebox.showwarning("Missing data", "Name and category are required")
            return None
        try:
            price = float(self.f_price.get())
            stock = int(self.f_stock.get())
            if price < 0 or stock < 0:
                raise ValueError
        except ValueError:
            messagebox.showwarning("Invalid data", "Price and stock must be positive numbers")
            return None
        return name, cat, price, stock

    def after_menu_change(self):
        self.load_admin_menu()
        self.load_menu()

    def add_item(self):
        data = self.read_form()
        if not data:
            return
        con = db()
        try:
            con.execute("INSERT INTO items (name, category, price, stock) VALUES (?,?,?,?)", data)
            con.commit()
        except sqlite3.IntegrityError:
            messagebox.showerror("Duplicate", "An item with this name already exists")
        con.close()
        self.after_menu_change()

    def update_item(self):
        sel = self.admin_tree.selection()
        data = self.read_form()
        if not sel or not data:
            return
        con = db()
        con.execute("UPDATE items SET name=?, category=?, price=?, stock=? WHERE id=?", data + (int(sel[0]),))
        con.commit()
        con.close()
        self.after_menu_change()

    def delete_item(self):
        sel = self.admin_tree.selection()
        if sel and messagebox.askyesno("Delete", "Delete this item?"):
            con = db()
            con.execute("DELETE FROM items WHERE id=?", (int(sel[0]),))
            con.commit()
            con.close()
            self.after_menu_change()

    def build_report_tab(self):
        self.report_text = tk.Text(self.report_tab, font=("Courier", 11), state="disabled")
        self.report_text.pack(fill="both", expand=True, padx=8, pady=8)
        ttk.Button(self.report_tab, text="Refresh", command=self.refresh_report).pack(pady=4)
        self.refresh_report()

    def refresh_report(self):
        today = datetime.date.today().strftime("%Y-%m-%d")
        con = db()
        count, revenue = con.execute(
            "SELECT COUNT(*), COALESCE(SUM(total), 0) FROM orders WHERE date(created_at)=?", (today,)).fetchone()
        top = con.execute(
            """SELECT item_name, SUM(qty) AS q FROM order_items oi
               JOIN orders o ON o.id = oi.order_id
               WHERE date(o.created_at)=? GROUP BY item_name ORDER BY q DESC LIMIT 5""", (today,)).fetchall()
        low = con.execute("SELECT name, stock FROM items WHERE stock <= 5 ORDER BY stock").fetchall()
        con.close()

        lines = [f"Report for {today}", "=" * 35,
                 f"Orders today : {count}", f"Revenue today: {revenue:.2f}", "",
                 "Top selling items:"]
        lines += [f"  {r['item_name']:<20} {r['q']}" for r in top] or ["  (no sales yet)"]
        lines += ["", "Low stock (5 or less):"]
        lines += [f"  {r['name']:<20} {r['stock']}" for r in low] or ["  (everything is fine)"]

        self.report_text.config(state="normal")
        self.report_text.delete("1.0", "end")
        self.report_text.insert("end", "\n".join(lines))
        self.report_text.config(state="disabled")


if __name__ == "__main__":
    init_db()
    logged_in = show_login()
    if logged_in:
        CafeApp(logged_in).mainloop()