# Backend Setup

## Prerequisites
- Python 3.11+
- MySQL running locally

## Setup Steps

1. Create and activate a virtual environment:
   \`\`\`
   python3 -m venv venv
   source venv/bin/activate
   \`\`\`

2. Install dependencies:
   \`\`\`
   pip install -r requirements.txt
   \`\`\`

3. Create a `.env` file in this folder with:
   \`\`\`
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=attendance_tracker
   \`\`\`

4. Make sure the database exists (run the schema file if needed):
   \`\`\`
   mysql -u root -p < ../database/schema.sql
   \`\`\`

5. Run the server:
   \`\`\`
   uvicorn app:app --reload
   \`\`\`

6. Visit `http://127.0.0.1:8000/docs` to test the API.
