// One shared Prisma client for the whole API. Creating a new PrismaClient in
// every file would open too many MySQL connections. Always import this file.
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

module.exports = prisma;
