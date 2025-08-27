-- Delete all existing data in the correct order to handle foreign key constraints
DELETE FROM "CaseLawyerRelation";
DELETE FROM "CaseClientRelation";
DELETE FROM "Document";
DELETE FROM "Note";
DELETE FROM "Task";
DELETE FROM "TimelineItem";
DELETE FROM "Timeline";
DELETE FROM "Case"; 