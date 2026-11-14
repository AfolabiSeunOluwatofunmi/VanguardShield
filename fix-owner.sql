UPDATE "User" SET "isVerified" = 1 WHERE email = 'timmygilded222@gmail.com';
UPDATE "User" SET "plan" = 'PRO' WHERE email = 'timmygilded222@gmail.com';
UPDATE "User" SET "role" = 'ADMIN' WHERE email = 'timmygilded222@gmail.com';
SELECT email, "isVerified", plan, role FROM "User" WHERE email = 'timmygilded222@gmail.com';
