SELECT 
    s.student_id,
    s.full_name,
    s.major,
    s.class_name,
    s.cpa,
    a.admission_method,
    a.admission_score,
    COUNT(DISTINCT l.external_event_id) AS total_lms_events,
    i.company_name AS internship_company,
    i.evaluation_score AS internship_score
FROM [dbo].[students] s
LEFT JOIN [dbo].[admission_records] a ON s.student_id = a.student_id
LEFT JOIN [dbo].[lms_activities] l ON s.student_id = l.student_id
LEFT JOIN [dbo].[internship_records] i ON s.student_id = i.student_id
GROUP BY 
    s.student_id, s.full_name, s.major, s.class_name, s.cpa,
    a.admission_method, a.admission_score,
    i.company_name, i.evaluation_score
ORDER BY s.student_id;