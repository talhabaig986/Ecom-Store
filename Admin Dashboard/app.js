import { firebaseConfig } from './config/firebase_config.js'
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { getFirestore, collection, getDocs } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";
import { showPopup } from './theme.js';

const app = (getApps().find(a => a.name === "admin-app") || initializeApp(firebaseConfig, "admin-app"))
const db = getFirestore(app)

let users = document.getElementById("users")
let Category = document.getElementById("Category")
let product = document.getElementById("product")
let totalOrders = document.getElementById("totalOrders")
let pendingOrders = document.getElementById("pendingOrders")
let completeOrders = document.getElementById("completeOrders")
function formatTimestamp(ts) {
    if (!ts) return "";
    if (typeof ts.toDate === "function") {
        return ts.toDate().toLocaleString();
    }
    if (ts.seconds !== undefined) {
        return new Date(ts.seconds * 1000).toLocaleString();
    }
    return String(ts);
}

function getOrderTimeMs(ts) {
    if (!ts) return 0;
    if (typeof ts.toMillis === "function") return ts.toMillis();
    if (ts.seconds !== undefined) return ts.seconds * 1000;
    return 0;
}

function formatOrderNumber(index) {
    return String(index + 1).padStart(4, "0");
}

function formatDollar(amount) {
    const num = Number(String(amount ?? 0).replace(/[^0-9.-]/g, "")) || 0;
    return `Rs ${num}`;
}

function autoFitColumns(rows) {
    if (!rows || !rows.length) return [];
    const keys = Object.keys(rows[0]);
    return keys.map((key) => {
        let maxLen = key.length;
        for (const row of rows) {
            const val = row[key] === undefined || row[key] === null ? "" : String(row[key]);
            if (val.length > maxLen) {
                maxLen = val.length;
            }
        }
        return { wch: Math.min(Math.max(maxLen + 4, 12), 50) };
    });
}

async function getAllStats() {
    const userRef = collection(db, "users")
    const data = await getDocs(userRef)
    users.innerText = data.docs.length || 0
}

async function getAllStatsCategory() {
    const categoryRef = collection(db, "Category")
    const data = await getDocs(categoryRef)
    Category.innerText = data.docs.length || 0
}

async function getAllStatsProducts() {
    const ProductsRef = collection(db, "Products")
    const data = await getDocs(ProductsRef)
    product.innerText = data.docs.length || 0
}

async function getAllStatsOrders() {
    const ordersRef = collection(db, "Orders")
    const data = await getDocs(ordersRef)
    let pendingCount = 0
    let completeCount = 0

    data.docs.forEach((doc) => {
        const status = (doc.data().orderStatus || "").toString().trim().toLowerCase()
        if (status === "pending") {
            pendingCount++
        } else if (status === "complete" || status === "completed") {
            completeCount++
        }
    })

    totalOrders.innerText = data.docs.length || 0
    pendingOrders.innerText = pendingCount
    completeOrders.innerText = completeCount
}

async function getAllRecentOrder() {
    let recentOrder = document.getElementById("recentOrder")
    const querySnapshot = await getDocs(collection(db, "Orders"));

    const loadingRow = document.getElementById("recentOrderLoading");
    if (loadingRow) loadingRow.remove();

    if (querySnapshot.docs.length === 0) {
        recentOrder.innerHTML += `
        <tr>
            <td colspan="4" style="text-align:center;">No data found</td>
        </tr>
        `;
        return;
    }

    const sortedDocs = [...querySnapshot.docs].sort(
        (a, b) => getOrderTimeMs(a.data().createdAt) - getOrderTimeMs(b.data().createdAt)
    );

    const withNumbers = sortedDocs.map((doc, idx) => ({
        orderNo: formatOrderNumber(idx),
        data: doc.data()
    }));

    const latestThree = withNumbers.slice(-3).reverse();

    latestThree.forEach(({ orderNo, data: item }) => {
        const statusRaw = (item.orderStatus || "pending").toString().trim()
        const status = statusRaw.toLowerCase()
        const statusClass = (status.includes("complete") || status.includes("deliver") || status.includes("done"))
            ? "complete"
            : (status.includes("accept") || status.includes("process") || status.includes("continue") || status.includes("ship"))
                ? "accept"
                : (status.includes("cancel") || status.includes("reject"))
                    ? "cancel"
                    : "pending"

        recentOrder.innerHTML += `
        <tr>
            <th>#${orderNo}</th>
            <th>${item.customerName || item.userId || "Guest"}</th>
            <th>${formatDollar(item.totalPrice)}</th>
            <th><span class="ecom-status-pill ecom-st-${statusClass}"><span class="ecom-st-dot"></span>${statusRaw}</span></th>
        </tr>
        `
    });
}

getAllStats()
getAllStatsCategory()
getAllStatsProducts()
getAllStatsOrders()
getAllRecentOrder()

async function downloadExcel() {
    const excelBtn = document.getElementById("excelBtn")
    const originalText = excelBtn ? excelBtn.innerText : ""
    if (excelBtn) {
        excelBtn.disabled = true
        excelBtn.innerText = "⏳ Generating Excel..."
    }

    try {
        const [usersSnap, categorySnap, productsSnap, ordersSnap] = await Promise.all([
            getDocs(collection(db, "users")),
            getDocs(collection(db, "Category")),
            getDocs(collection(db, "Products")),
            getDocs(collection(db, "Orders"))
        ]);

        const userMap = {};
        const usersData = usersSnap.docs.map((docSnap, idx) => {
            const d = docSnap.data();
            const uid = d.uid || d.userId || docSnap.id;
            userMap[docSnap.id] = d;
            userMap[uid] = d;
            return {
                "S.No": String(idx + 1),
                "Name": d.name || "",
                "Email": d.email || "",
                "Contact No": d.contactNo || "",
                "Account Status": d.disabled ? "Disabled" : "Active"
            };
        });

        const categoryData = categorySnap.docs.map((docSnap, idx) => {
            const d = docSnap.data();
            return {
                "S.No": String(idx + 1),
                "Category Name": d.categoryName || "",
                "Created At": formatTimestamp(d.createdAt)
            };
        });

        const productsData = productsSnap.docs.map((docSnap, idx) => {
            const d = docSnap.data();
            return {
                "S.No": String(idx + 1),
                "Product Name": d.productName || "",
                "Category": d.productCategory || "",
                "Price": formatDollar(d.productPrice),
                "Description": d.productDescription || "",
                "Created At": formatTimestamp(d.createdAt)
            };
        });

        let completeCount = 0;
        let pendingCount = 0;
        let cancelCount = 0;
        let otherCount = 0;
        let completedIncome = 0;
        let totalAllOrdersAmount = 0;

        const sortedOrders = [...ordersSnap.docs].sort(
            (a, b) => getOrderTimeMs(a.data().createdAt) - getOrderTimeMs(b.data().createdAt)
        );

        const ordersData = sortedOrders.map((docSnap, idx) => {
            const d = docSnap.data();
            const statusRaw = (d.orderStatus || "").toString().trim();
            const statusLower = statusRaw.toLowerCase();
            const amount = Number(String(d.totalPrice ?? 0).replace(/[^0-9.-]/g, "")) || 0;
            const customer = userMap[d.userId] || {};

            totalAllOrdersAmount += amount;

            if (statusLower === "complete" || statusLower === "completed") {
                completeCount++;
                completedIncome += amount;
            } else if (statusLower === "pending") {
                pendingCount++;
            } else if (statusLower === "cancel" || statusLower === "cancelled") {
                cancelCount++;
            } else {
                otherCount++;
            }

            const itemsList = Array.isArray(d.products)
                ? d.products.map(p => `${p.productName || "Item"} (x${p.quantity || 1} - ${formatDollar(p.productPrice)})`).join(", ")
                : "";

            return {
                "S.No": String(idx + 1),
                "Order No": formatOrderNumber(idx),
                "Customer Name": customer.name || d.customerName || (d.userId === "guest" ? "Guest" : "Unknown"),
                "Customer Email": customer.email || d.customerEmail || "",
                "Total Price": formatDollar(amount),
                "Order Status": statusRaw || "pending",
                "Items Count": String(Array.isArray(d.products) ? d.products.length : 0),
                "Products": itemsList,
                "Created At": formatTimestamp(d.createdAt)
            };
        });

        const summaryData = [
            { "Metric": "Total Orders", "Value": String(ordersSnap.docs.length) },
            { "Metric": "Complete Orders", "Value": String(completeCount) },
            { "Metric": "Pending Orders", "Value": String(pendingCount) },
            { "Metric": "Cancel Orders", "Value": String(cancelCount) },
            { "Metric": "Other Status Orders", "Value": String(otherCount) },
            { "Metric": "Total Users", "Value": String(usersSnap.docs.length) },
            { "Metric": "Total Categories", "Value": String(categorySnap.docs.length) },
            { "Metric": "Total Products", "Value": String(productsSnap.docs.length) },
            { "Metric": "Total Income (Complete Orders)", "Value": formatDollar(completedIncome) },
            { "Metric": "Total Amount (All Orders)", "Value": formatDollar(totalAllOrdersAmount) }
        ];

        const workbook = window.XLSX.utils.book_new();

        const ordersRows = ordersData.length ? ordersData : [{ "Message": "No Orders Found" }];
        const usersRows = usersData.length ? usersData : [{ "Message": "No Users Found" }];
        const categoryRows = categoryData.length ? categoryData : [{ "Message": "No Categories Found" }];
        const productsRows = productsData.length ? productsData : [{ "Message": "No Products Found" }];

        const summarySheet = window.XLSX.utils.json_to_sheet(summaryData);
        summarySheet["!cols"] = autoFitColumns(summaryData);

        const ordersSheet = window.XLSX.utils.json_to_sheet(ordersRows);
        ordersSheet["!cols"] = autoFitColumns(ordersRows);

        const usersSheet = window.XLSX.utils.json_to_sheet(usersRows);
        usersSheet["!cols"] = autoFitColumns(usersRows);

        const categorySheet = window.XLSX.utils.json_to_sheet(categoryRows);
        categorySheet["!cols"] = autoFitColumns(categoryRows);

        const productsSheet = window.XLSX.utils.json_to_sheet(productsRows);
        productsSheet["!cols"] = autoFitColumns(productsRows);

        window.XLSX.utils.book_append_sheet(workbook, summarySheet, "Summary");
        window.XLSX.utils.book_append_sheet(workbook, ordersSheet, "Orders");
        window.XLSX.utils.book_append_sheet(workbook, usersSheet, "Users");
        window.XLSX.utils.book_append_sheet(workbook, categorySheet, "Category");
        window.XLSX.utils.book_append_sheet(workbook, productsSheet, "Products");

        window.XLSX.writeFile(workbook, "Admin_Report.xlsx");
        showPopup("Excel report downloaded successfully", "success");
    } catch (error) {
        console.error("Error generating Excel report:", error);
        showPopup("Failed to generate Excel report", "error");
    } finally {
        if (excelBtn) {
            excelBtn.disabled = false
            excelBtn.innerText = originalText
        }
    }
}

window.downloadExcel = downloadExcel;
