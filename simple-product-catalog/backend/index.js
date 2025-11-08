const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const employeeRoutes = require("./src/routes/employeeRoutes");
const DB_FILE = path.join(__dirname, "db.json");

const app = express();
app.use(cors());
app.use(express.json());

//commenting due to error
// export const AppDataSource = new DataSource({
//   type: "mssql",
//   host: "localhost",
//   port: 1433,
//   username: "dhiraj", // <-- check this
//   password: "root", // <-- check this
//   database: "employees_db",
//   options: {
//     encrypt: false, // set true if using Azure
//     trustServerCertificate: true,
//   },
// });

// AppDataSource.initialize()
//   .then(() => {
//     console.log("Data Source initialized");
//   })
//   .catch((err) => {
//     console.error("Error during Data Source initialization", err);
//   });

// ✅ Seed initial data
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(
    DB_FILE,
    JSON.stringify(
      {
        employees: [
          {
            id: 1,
            name: "John Doe",
            department: "Engineering",
            salary: 60000,
            joiningDate: "2020-01-15",
            email: "john.doe@example.com",
            createdAt: new Date().toISOString(),
          },
          {
            id: 2,
            name: "Jane Smith",
            department: "Finance",
            salary: 70000,
            joiningDate: "2021-06-20",
            email: "jane.smith@example.com",
            createdAt: new Date().toISOString(),
          },
          {
            id: 3,
            name: "Mike Johnson",
            department: "HR",
            salary: 50000,
            joiningDate: "2019-11-10",
            email: "mike.johnson@example.com",
            createdAt: new Date().toISOString(),
          },
          {
            id: 4,
            name: "Emma Brown",
            department: "Engineering",
            salary: 65000,
            joiningDate: "2022-03-05",
            email: "emma.brown@example.com",
            createdAt: new Date().toISOString(),
          },
        ],
      },
      null,
      2
    ),
    "utf-8"
  );
}

app.use("/employees", employeeRoutes);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`✅ Employee API running on port ${PORT}`);
});
