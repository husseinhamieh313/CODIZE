-- Gives the website its own SQL Server login that can only touch the Codize database.
-- Today it logs in as "sa", which controls the WHOLE server: if the site were ever hacked, so would every database on it.
-- Run once in SSMS (as sa or a Windows admin), after changing the password below. Never commit the real password.
USE [master];
CREATE LOGIN codize_app WITH PASSWORD = N'PUT-A-LONG-RANDOM-PASSWORD-HERE', CHECK_POLICY = ON, DEFAULT_DATABASE = [codize-new];
GO
USE [codize-new]; -- change this if your DB_NAME is different
CREATE USER codize_app FOR LOGIN codize_app;
ALTER ROLE db_datareader ADD MEMBER codize_app;
ALTER ROLE db_datawriter ADD MEMBER codize_app;
ALTER ROLE db_ddladmin ADD MEMBER codize_app; -- the server creates missing tables when it starts
GO
