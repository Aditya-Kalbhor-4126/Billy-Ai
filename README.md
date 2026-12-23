# Billy AI

### AI-Powered Billing and Inventory Management for Smart Shopkeeping

Billy AI is a web-based billing and inventory management system designed to simplify everyday shop operations. It aims to make billing faster and inventory management easier through an intuitive interface and AI-powered capabilities.
---

## 1. Problem Statement

Small retail shops often depend on manual billing and inventory tracking. These processes can be time-consuming and may lead to calculation errors, inefficient stock management, and difficulty maintaining customer and sales records.

Many existing solutions can also be complicated for small shop owners to use.

## 2. Our Solution

Billy AI aims to provide a simple and accessible platform that brings billing, product management, inventory tracking, and customer management together in one place.

The project explores AI-powered and voice-based interactions to make everyday shopkeeping tasks easier and more efficient.

## 3. Key Features

The following features describe the project's intended functionality. Confirm each one against the current implementation before marking it as fully operational.

- **Billing Management:** Create and manage customer bills.
- **Product Catalogue:** Maintain product information and pricing.
- **Inventory Management:** Track product stock and update quantities.
- **Stock Management:** Support stock updates based on billing activity.
- **Customer Management:** Maintain customer-related information.
- **Voice-Based Billing:** Explore natural-language voice input for billing operations.
- **Bill History:** Maintain access to previous billing records.
- **PDF Invoices:** Generate downloadable invoices.
- **Modern Interface:** A clean, user-friendly interface designed around a yellow-themed visual identity.

## 4. Technology Stack

| Component         | Technology                      |
| ----------------- | ------------------------------- |
| Frontend          | HTML, CSS, JavaScript           |
| Backend           | Node.js, Express.js             |
| Database          | Supabase / PostgreSQL           |
| Authentication    | Supabase Authentication         |
| Development Tools | Visual Studio Code, Git, GitHub |

## 5. Project Structure

```text
Billy-AI/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── supabase.js
│   │   └── server.js
│   │
│   ├── migrations/
│   ├── package.json
│   └── .env.example
│
├── index.html
├── script.js
├── style.css
│
├── .gitignore
└── README.md
```

*Note: The structure above is a simplified overview. Refer to the repository for the complete directory structure.*

## 6. Getting Started

Follow these steps to run Billy AI locally.

### Prerequisites

Make sure you have installed:

- Node.js and npm
- Visual Studio Code
- Git
- A Supabase project

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

Navigate into the project folder:

```bash
cd Billy-AI
```

### Step 2: Configure the Backend

Navigate to the backend directory:

```bash
cd backend
```

Install the dependencies:

```bash
npm install
```

Create a `.env` file inside the `backend` directory using `.env.example` as a reference.

Configure the required environment variables:

```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_DB_URL=your_database_connection_url
SESSION_SECRET=your_session_secret
```

**Important:** Never upload your actual `.env` file or private credentials to GitHub.

### Step 3: Configure the Database

1. Create a Supabase project.
2. Configure the required database credentials.
3. Apply the SQL migration files from the `backend/migrations` directory in the correct order.
4. Ensure the authentication and database policies are configured correctly.

### Step 4: Start the Backend

From the `backend` directory, run:

```bash
npm run dev
```

The backend should start on:

```text
http://localhost:3000
```

### Step 5: Start the Frontend

Open the project folder in Visual Studio Code.

1. Open `index.html`.
2. Right-click the file.
3. Select **Open with Live Server**.
4. The application should open in your browser.

Make sure the frontend's API configuration points to the correct backend address.

## 7. Security

- Environment variables are used for sensitive configuration.
- Authentication is handled through Supabase.
- Database access is protected through configured access policies.
- Private credentials should never be committed to the repository.

## 8. Future Scope

Potential improvements include:

- Improved multilingual voice-based billing.
- Hindi and Marathi language support.
- More advanced AI-powered assistance.
- Enhanced sales analytics and business insights.
- Additional inventory management capabilities.
- Cloud deployment for easier access.

---

*Billy AI — Making everyday shopkeeping smarter, simpler, and more efficient.*
