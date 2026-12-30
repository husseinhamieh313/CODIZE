IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'content')
BEGIN
  CREATE TABLE content (
    k VARCHAR(50) NOT NULL PRIMARY KEY,
    v NVARCHAR(MAX) NOT NULL,
    updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
  );
END;

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'messages')
BEGIN
  CREATE TABLE messages (
    id INT IDENTITY(1,1) PRIMARY KEY,
    name NVARCHAR(100) NOT NULL,
    email VARCHAR(200) NOT NULL,
    phone VARCHAR(40) NOT NULL DEFAULT '',
    company NVARCHAR(100) NOT NULL DEFAULT N'',
    type NVARCHAR(50) NOT NULL DEFAULT N'',
    message NVARCHAR(MAX) NOT NULL,
    date DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
  );
END;

-- For a database created before the "phone" field existed: add the column without losing data.
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('messages') AND name = 'phone')
BEGIN
  ALTER TABLE messages ADD phone VARCHAR(40) NOT NULL DEFAULT '';
END;

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'testimonial_submissions')
BEGIN
  CREATE TABLE testimonial_submissions (
    id INT IDENTITY(1,1) PRIMARY KEY,
    quote NVARCHAR(MAX) NOT NULL,
    name NVARCHAR(100) NOT NULL,
    position NVARCHAR(100) NOT NULL DEFAULT N'',
    company NVARCHAR(100) NOT NULL DEFAULT N'',
    date DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
  );
END;

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'uploads')
BEGIN
  CREATE TABLE uploads (
    id VARCHAR(32) NOT NULL PRIMARY KEY,
    mime VARCHAR(50) NOT NULL,
    data VARBINARY(MAX) NOT NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
  );
END;
