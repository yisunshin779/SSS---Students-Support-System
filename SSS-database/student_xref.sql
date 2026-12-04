USE [SSS_DATABASE];
GO

SELECT 
    x.source_system,
    x.source_id,
    x.student_id,
    x.match_rule,
    x.confidence,
    x.status,
    s.email,
    CASE 
        WHEN s.national_id IS NOT NULL 
        THEN LEFT(s.national_id, 3) + '******' + RIGHT(s.national_id, 3)
        ELSE NULL 
    END AS masked_national_id,
    x.note
FROM [dbo].[student_xref] x
LEFT JOIN [dbo].[students] s ON x.student_id = s.student_id
ORDER BY x.status ASC, x.source_system ASC;