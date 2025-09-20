"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// WARNING: Do not store real credentials in this file.
// Use environment variables for production.
const dbConfig = {
    user: 'postgres', // Replace with your PostgreSQL username
    host: 'localhost',
    database: 'grocer_ease', // Replace with your database name
    password: '123456', // Replace with your PostgreSQL password
    port: 5432,
};
exports.default = dbConfig;
