# Bitespeed Identity Reconciliation Service

A web service that identifies and tracks customer identity across multiple purchases using different contact information.

## 🔗 Hosted Endpoint

> **Base URL**:` https://bitespeed-assesment.onrender.com/`
>
> **POST** `/identify` — Identity reconciliation endpoint
## ScreenShot
![Demo](https://i.ibb.co/gcZrGLB/Screenshot-from-2026-02-27-00-48-04.png)
## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: SQLite via Prisma ORM
- **Hosting**: Render.com

## Local Setup

```bash
# Install dependencies
npm install

# Run database migrations
npx prisma migrate dev --name init

# Start development server
npm run dev
```

The server starts on `http://localhost:3000`.

## API Usage

### `POST /identify`

**Request Body** (JSON):
```json
{
  "email": "mcfly@hillvalley.edu",
  "phoneNumber": "123456"
}
```

At least one of `email` or `phoneNumber` must be provided.

**Response** (200 OK):
```json
{
  "contact": {
    "primaryContactId": 1,
    "emails": ["lorraine@hillvalley.edu", "mcfly@hillvalley.edu"],
    "phoneNumbers": ["123456"],
    "secondaryContactIds": [23]
  }
}
```

### How It Works

1. **New Customer**: If no existing contacts match, a new primary contact is created.
2. **Returning Customer (new info)**: If email or phone matches an existing contact but the request includes new information, a secondary contact is created and linked to the primary.
3. **Merging Identities**: If the request links two previously separate primary contacts (e.g., by using the email from one and phone from another), the newer primary is demoted to secondary under the older one.

