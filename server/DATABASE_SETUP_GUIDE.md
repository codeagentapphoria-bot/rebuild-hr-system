# PostgreSQL Database Setup Guide

## Phase 1 Completion - Database Setup

This guide will help you complete Phase 1 by setting up the PostgreSQL database for the HR Management System.

### Prerequisites

- PostgreSQL installed on your system
- Admin access to PostgreSQL

### Step 1: Install PostgreSQL (if not already installed)

#### Ubuntu/Debian:
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
```

#### CentOS/RHEL:
```bash
sudo yum install postgresql postgresql-server postgresql-contrib
```

#### macOS (using Homebrew):
```bash
brew install postgresql
brew services start postgresql
```

### Step 2: Start PostgreSQL Service

#### Ubuntu/Debian:
```bash
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

#### CentOS/RHEL:
```bash
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

#### macOS:
```bash
brew services start postgresql
```

### Step 3: Create Database and User

1. **Connect to PostgreSQL as superuser:**
```bash
sudo -u postgres psql
```

2. **Create the database:**
```sql
CREATE DATABASE hr_management_system;
```

3. **Create the user:**
```sql
CREATE USER hr_admin WITH PASSWORD 'your_secure_password_here';
```

4. **Grant privileges:**
```sql
GRANT ALL PRIVILEGES ON DATABASE hr_management_system TO hr_admin;
```

5. **Exit PostgreSQL:**
```sql
\q
```

### Step 4: Update .env File

Update your `.env` file with the correct database password:

```bash
# Edit the .env file
nano .env

# Update this line with your actual password:
DB_PASSWORD=your_actual_secure_password_here
```

### Step 5: Test Database Connection

Run the connection test to verify everything is working:

```bash
npm run test:connection
```

You should see:
```
✅ Database connection successful
✅ Database Health Check: Status: healthy
```

### Step 6: Verify Phase 1 Completion

Once the database connection test passes, Phase 1 is complete! You should see:

```
🎉 All tests passed! System is ready for Phase 2.
```

### Troubleshooting

#### Connection Refused Error:
- Make sure PostgreSQL is running: `sudo systemctl status postgresql`
- Check if PostgreSQL is listening on port 5432: `sudo netstat -tlnp | grep 5432`

#### Authentication Failed Error:
- Verify the username and password in your `.env` file
- Make sure the user has the correct privileges
- Check PostgreSQL authentication configuration

#### Database Does Not Exist Error:
- Make sure you created the database: `hr_management_system`
- Verify the database name in your `.env` file

### Security Notes

1. **Change Default Password**: Make sure to use a strong, unique password for the `hr_admin` user
2. **Network Security**: For production, configure PostgreSQL to only accept connections from trusted hosts
3. **SSL Configuration**: Enable SSL for production environments

### Next Steps

Once Phase 1 is complete, you can proceed to Phase 2: Database Schema Migration.

The system will be ready to:
- Run database migrations
- Seed initial data
- Continue with the full implementation

---

**Phase 1 Status**: Ready to complete with database setup
**Next Phase**: Phase 2 - Database Schema Migration
