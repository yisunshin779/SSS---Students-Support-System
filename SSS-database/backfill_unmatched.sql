SELECT 
    'LMS_ACTIVITIES' AS source_table, 
    COUNT(*) AS total_records, 
    SUM(CASE WHEN student_id IS NULL THEN 1 ELSE 0 END) AS unmatched_count
FROM [dbo].[lms_activities]
UNION ALL
SELECT 
    'ADMISSION_RECORDS', 
    COUNT(*), 
    SUM(CASE WHEN student_id IS NULL THEN 1 ELSE 0 END)
FROM [dbo].[admission_records]
UNION ALL
SELECT 
    'INTERNSHIP_RECORDS', 
    COUNT(*), 
    SUM(CASE WHEN student_id IS NULL THEN 1 ELSE 0 END)
FROM [dbo].[internship_records];