USE SSS_DATABASE;
GO

-- ============================================================================
-- 1. Bảng students (Golden Record - Nguồn SIS)
-- ============================================================================
IF OBJECT_ID('dbo.students', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.students (
        student_id     VARCHAR(10)   NOT NULL PRIMARY KEY,
        full_name      NVARCHAR(255) NOT NULL,
        email          VARCHAR(150)  NULL,
        major          NVARCHAR(255) NULL,
        class_name     NVARCHAR(50)  NULL,
        department     NVARCHAR(255) NULL,
        admission_year INT           NULL,
        cpa            FLOAT         NULL,
        status         VARCHAR(30)   NULL,
        national_id    VARCHAR(12)   NULL UNIQUE,
        last_synced_at DATETIME2     NULL
    );
END
ELSE
BEGIN
    IF COL_LENGTH('dbo.students', 'admission_year') IS NULL
        ALTER TABLE dbo.students ADD admission_year INT NULL;
    IF COL_LENGTH('dbo.students', 'last_synced_at') IS NULL
        ALTER TABLE dbo.students ADD last_synced_at DATETIME2 NULL;
    IF COL_LENGTH('dbo.students', 'email') IS NULL
        ALTER TABLE dbo.students ADD email VARCHAR(150) NULL;
    IF COL_LENGTH('dbo.students', 'status') IS NULL
        ALTER TABLE dbo.students ADD status VARCHAR(30) NULL;
END
GO

-- ============================================================================
-- 2. Bảng student_xref (Identity Mapping Registry - ADR 01)
-- ============================================================================
IF OBJECT_ID('dbo.student_xref', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.student_xref (
        id            BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        source_system VARCHAR(20)          NOT NULL,
        source_id     VARCHAR(64)          NOT NULL,
        student_id    VARCHAR(10)          NULL,
        match_rule    VARCHAR(30)          NULL,
        confidence    FLOAT                NULL,
        status        VARCHAR(20)          NOT NULL,
        note          NVARCHAR(255)        NULL,
        updated_at    DATETIME2            NULL,

        CONSTRAINT UQ_student_xref_source UNIQUE (source_system, source_id),
        CONSTRAINT FK_student_xref_student FOREIGN KEY (student_id)
            REFERENCES dbo.students(student_id)
    );

    CREATE INDEX IX_student_xref_student_id ON dbo.student_xref(student_id);
    CREATE INDEX IX_student_xref_status     ON dbo.student_xref(status);
END
GO

-- ============================================================================
-- 3. Bảng admission_records (Dữ liệu Tuyển sinh đầu vào)
-- ============================================================================
IF OBJECT_ID('dbo.admission_records', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.admission_records (
        id                  BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        admission_code      VARCHAR(64)          NOT NULL UNIQUE,
        national_id         VARCHAR(12)          NOT NULL,
        student_id          VARCHAR(10)          NULL, -- NULL nếu chưa khớp SIS
        full_name           NVARCHAR(255)        NOT NULL,
        admission_year      INT                  NOT NULL,
        admission_method    NVARCHAR(100)        NULL,
        subject_combination VARCHAR(20)          NULL,
        admission_score     FLOAT                NULL,
        high_school_name    NVARCHAR(255)        NULL,
        priority_area       VARCHAR(20)          NULL,
        last_synced_at      DATETIME2            NULL,

        CONSTRAINT FK_admission_student FOREIGN KEY (student_id)
            REFERENCES dbo.students(student_id)
    );

    CREATE INDEX IX_admission_student_id  ON dbo.admission_records(student_id);
    CREATE INDEX IX_admission_national_id ON dbo.admission_records(national_id);
END
GO

-- ============================================================================
-- 4. Bảng lms_activities (Nhật ký hoạt động học tập từ LMS)
-- ============================================================================
IF OBJECT_ID('dbo.lms_activities', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.lms_activities (
        id                BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        external_event_id VARCHAR(64)          NOT NULL UNIQUE,
        lms_user_id       VARCHAR(64)          NOT NULL,
        student_id        VARCHAR(10)          NULL, -- NULL nếu chưa khớp SIS
        course_code       VARCHAR(30)          NULL,
        event_type        VARCHAR(50)          NOT NULL,
        details           NVARCHAR(500)        NULL,
        occurred_at       DATETIME2            NOT NULL,
        last_synced_at    DATETIME2            NULL,

        CONSTRAINT FK_lms_student FOREIGN KEY (student_id)
            REFERENCES dbo.students(student_id)
    );

    CREATE INDEX IX_lms_student_id  ON dbo.lms_activities(student_id);
    CREATE INDEX IX_lms_occurred_at ON dbo.lms_activities(occurred_at);
END
GO

-- ============================================================================
-- 5. Bảng internship_records (Kết quả thực tập từ Doanh nghiệp)
-- ============================================================================
IF OBJECT_ID('dbo.internship_records', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.internship_records (
        id                    BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        external_placement_id VARCHAR(64)          NOT NULL UNIQUE,
        student_id            VARCHAR(10)          NULL, -- NULL nếu chưa khớp SIS
        company_name          NVARCHAR(255)        NOT NULL,
        position_title        NVARCHAR(150)        NULL,
        semester              VARCHAR(20)          NULL,
        status                VARCHAR(30)          NULL,
        mentor_name           NVARCHAR(150)        NULL,
        evaluation_score      FLOAT                NULL,
        mentor_feedback       NVARCHAR(1000)       NULL,
        start_date            DATE                 NULL,
        end_date              DATE                 NULL,
        last_synced_at        DATETIME2            NULL,

        CONSTRAINT FK_internship_student FOREIGN KEY (student_id)
            REFERENCES dbo.students(student_id)
    );

    CREATE INDEX IX_internship_student_id ON dbo.internship_records(student_id);
END
GO

-- ============================================================================
-- 6. Nạp dữ liệu mẫu đa nguồn (Gồm cả MATCHED và UNMATCHED để kiểm chứng)
-- ============================================================================

-- 6.1. Sinh viên gốc từ SIS
IF NOT EXISTS (SELECT 1 FROM dbo.students WHERE student_id = '20221234')
    INSERT INTO dbo.students (student_id, full_name, email, major, class_name, department, admission_year, cpa, status, national_id, last_synced_at)
    VALUES ('20221234', N'Nguyễn Văn A', 'a.nv221234@sis.hust.edu.vn', N'Computer Science', N'IT1-K67', N'School of ICT', 2022, 3.80, 'ACTIVE', '001204123456', SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.students WHERE student_id = '20225678')
    INSERT INTO dbo.students (student_id, full_name, email, major, class_name, department, admission_year, cpa, status, national_id, last_synced_at)
    VALUES ('20225678', N'Trần Văn B', 'b.tv225678@sis.hust.edu.vn', N'Computer Engineering', N'IT2-K67', N'School of ICT', 2022, 1.95, 'WARNING_1', '002204654321', SYSDATETIME());
GO

-- 6.2. Bảng ánh xạ student_xref (4 nguồn: SIS, ADMISSION, LMS, ENTERPRISE)
IF NOT EXISTS (SELECT 1 FROM dbo.student_xref WHERE source_system = 'SIS' AND source_id = '20221234')
    INSERT INTO dbo.student_xref (source_system, source_id, student_id, match_rule, confidence, status, note, updated_at)
    VALUES ('SIS', '20221234', '20221234', 'EXACT_STUDENT_ID', 1.0, 'MATCHED', N'Hồ sơ gốc SIS', SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.student_xref WHERE source_system = 'ADMISSION' AND source_id = 'TS2022-001')
    INSERT INTO dbo.student_xref (source_system, source_id, student_id, match_rule, confidence, status, note, updated_at)
    VALUES ('ADMISSION', 'TS2022-001', '20221234', 'EXACT_NATIONAL_ID', 1.0, 'MATCHED', N'Khớp CCCD đầu vào', SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.student_xref WHERE source_system = 'LMS' AND source_id = 'lms_20225678')
    INSERT INTO dbo.student_xref (source_system, source_id, student_id, match_rule, confidence, status, note, updated_at)
    VALUES ('LMS', 'lms_20225678', '20225678', 'EXACT_EMAIL', 1.0, 'MATCHED', N'Khớp email HUST', SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.student_xref WHERE source_system = 'ENTERPRISE' AND source_id = 'ENT-2026-01')
    INSERT INTO dbo.student_xref (source_system, source_id, student_id, match_rule, confidence, status, note, updated_at)
    VALUES ('ENTERPRISE', 'ENT-2026-01', '20221234', 'EXACT_STUDENT_ID', 1.0, 'MATCHED', N'Doanh nghiệp gửi theo MSSV', SYSDATETIME());

-- Bản ghi UNMATCHED (dữ liệu tuyển sinh đến trước khi SIS đồng bộ sinh viên)
IF NOT EXISTS (SELECT 1 FROM dbo.student_xref WHERE source_system = 'ADMISSION' AND source_id = 'TS2026-999')
    INSERT INTO dbo.student_xref (source_system, source_id, student_id, match_rule, confidence, status, note, updated_at)
    VALUES ('ADMISSION', 'TS2026-999', NULL, 'PENDING_SIS', 0.0, 'UNMATCHED', N'Chờ đồng bộ SIS để Backfill CCCD 001208999888', SYSDATETIME());
GO

-- 6.3. Dữ liệu Tuyển sinh
IF NOT EXISTS (SELECT 1 FROM dbo.admission_records WHERE admission_code = 'TS2022-001')
    INSERT INTO dbo.admission_records (admission_code, national_id, student_id, full_name, admission_year, admission_method, subject_combination, admission_score, high_school_name, priority_area, last_synced_at)
    VALUES ('TS2022-001', '001204123456', '20221234', N'Nguyễn Văn A', 2022, N'Thi THPT Quốc gia', 'A00', 28.45, N'THPT Chuyên Hà Nội - Amsterdam', 'KV3', SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.admission_records WHERE admission_code = 'TS2026-999')
    INSERT INTO dbo.admission_records (admission_code, national_id, student_id, full_name, admission_year, admission_method, subject_combination, admission_score, high_school_name, priority_area, last_synced_at)
    VALUES ('TS2026-999', '001208999888', NULL, N'Lê Thị C', 2026, N'Đánh giá tư duy', 'K00', 78.50, N'THPT Chu Văn An', 'KV3', SYSDATETIME());
GO

-- 6.4. Dữ liệu LMS
IF NOT EXISTS (SELECT 1 FROM dbo.lms_activities WHERE external_event_id = 'LMS-EVT-001')
    INSERT INTO dbo.lms_activities (external_event_id, lms_user_id, student_id, course_code, event_type, details, occurred_at, last_synced_at)
    VALUES ('LMS-EVT-001', 'lms_20225678', '20225678', 'IT4350', 'ABSENCE', N'Vắng buổi thực hành tuần 5 không phép', DATEADD(DAY, -3, SYSDATETIME()), SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.lms_activities WHERE external_event_id = 'LMS-EVT-002')
    INSERT INTO dbo.lms_activities (external_event_id, lms_user_id, student_id, course_code, event_type, details, occurred_at, last_synced_at)
    VALUES ('LMS-EVT-002', 'lms_20225678', '20225678', 'IT3080', 'LATE_SUBMISSION', N'Nộp trễ bài tập lớn Hệ điều hành 48 giờ', DATEADD(DAY, -1, SYSDATETIME()), SYSDATETIME());
GO

-- 6.5. Dữ liệu Thực tập Doanh nghiệp
IF NOT EXISTS (SELECT 1 FROM dbo.internship_records WHERE external_placement_id = 'ENT-2026-01')
    INSERT INTO dbo.internship_records (external_placement_id, student_id, company_name, position_title, semester, status, mentor_name, evaluation_score, mentor_feedback, start_date, end_date, last_synced_at)
    VALUES ('ENT-2026-01', '20221234', N'Viettel Digital', N'Backend Engineer Intern', '20261', 'COMPLETED', N'Phạm Minh Tuấn', 9.2, N'Nắm vững kiến trúc hệ thống, xử lý API tốt', '2026-06-01', '2026-08-30', SYSDATETIME());
GO

IF COL_LENGTH('dbo.students', 'accumulated_credits') IS NULL
    ALTER TABLE dbo.students ADD accumulated_credits INT NULL;

IF COL_LENGTH('dbo.students', 'debt_credits') IS NULL
    ALTER TABLE dbo.students ADD debt_credits INT NULL;
GO

-- Cập nhật cho sinh viên đã có
UPDATE dbo.students
SET accumulated_credits = 96, debt_credits = 0
WHERE student_id = '20221234';

-- Thêm sinh viên 20230001 khớp với màn hình Frontend
IF NOT EXISTS (SELECT 1 FROM dbo.students WHERE student_id = '20230001')
BEGIN
    INSERT INTO dbo.students (
        student_id, full_name, email, major, class_name, department,
        admission_year, cpa, status, national_id,
        accumulated_credits, debt_credits, last_synced_at
    )
    VALUES (
        '20230001', N'Nguyễn Văn A', 'a.nv230001@sis.hust.edu.vn',
        N'Khoa học máy tính', N'IT1-K68', N'Trường CNTT&TT',
        2023, 1.78, 'WARNING_1', '001205001234',
        68, 14, SYSDATETIME()
    );
END
GO