# UpsideDown FLEX - Automatic Attendance System

A modern, secure, and automatic attendance system using rotating QR codes.

## 🚀 Quick Start (Demo Mode)

To run this project on any laptop and access it from your phone:

### 1. Prerequisites
- **Node.js** installed on the laptop.
- **MongoDB Atlas** account (or local MongoDB).
- **Ngrok** account (for mobile/camera access).

### 2. Setup
1. Clone the repository.
2. Create a `.env` file in the `backend` folder:
   ```env
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=your_secret_key
   PORT=5000
   ```
3. Install dependencies:
   - In `backend/`: `npm install`
   - In `frontend/`: `npm install`

### 3. Running for Mobile Demo (The Success Path)
To use the camera on your phone, follow these exact steps:

1. **Build Frontend**:
   ```bash
   cd frontend
   npm run build
   ```
2. **Start Backend**:
   ```bash
   cd backend
   node server.js
   ```
3. **Start Ngrok Tunnel**:
   - In a new terminal: `npx ngrok config add-authtoken YOUR_TOKEN`
   - Then: `npx ngrok http 5000`
4. **Access on Phone**:
   - Open the `https://...` URL provided by Ngrok on your phone.
   - Click "Visit Site" on the Ngrok warning page.
   - Log in and the camera will work!

## 🧠 How it Works (The "Ngrok Magic")

### What is Ngrok?
Normally, `localhost` is only accessible on your laptop. Even if you use your IP address, mobile browsers block the camera because the connection isn't "Secure" (HTTPS).

**Ngrok** acts as a secure bridge:
1. It creates a public `https://` address.
2. It sends all traffic from that address to your laptop's port `5000`.
3. Because the address is HTTPS, your phone trusts it and allows **Camera Access**.

### What was that Authtoken?
The `authtoken` is your unique key that proves you own the Ngrok account. It allows you to create stable tunnels and use custom subdomains.

## 👥 Default Credentials
- **Admin**: `admin@upside.com` / `adminpassword123`
- **Teacher**: Register via Admin Dashboard
- **Student**: Register via Admin Dashboard with a unique roll number. Students log in with roll number + password.
