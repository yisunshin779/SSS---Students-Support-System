SELECT 
    s.student_id,
    s.full_name,
    s.cpa,
    l.course_code,
    l.event_type,
    l.details,
    l.occurred_at
FROM [dbo].[students] s
INNER JOIN [dbo].[lms_activities] l ON s.student_id = l.student_id
ORDER BY l.occurred_at DESC;