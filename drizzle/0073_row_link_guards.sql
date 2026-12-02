-- Links drizzle cannot express in db/schema.ts. Each one compares two tables, and a check()
-- cannot. A school can change hub in the same transaction that moves the fellows who lead its
-- groups; that one check waits until commit. Every other check runs on the write.
--
-- Null matches null. A student with no school can only be marked at a session with no school, and
-- a fellow with no hub can only lead a group at a school with no hub.

CREATE FUNCTION student_attendances_same_school() RETURNS trigger AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM students s
    JOIN intervention_sessions sess ON sess.id = NEW.session_id
    WHERE s.id = NEW.student_id
      AND s.school_id IS DISTINCT FROM sess.school_id
  ) THEN
    RAISE EXCEPTION 'student_attendances % marks a student at a different school from the session',
      NEW.id
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

CREATE TRIGGER student_attendances_same_school
BEFORE INSERT OR UPDATE OF student_id, session_id ON student_attendances
FOR EACH ROW EXECUTE FUNCTION student_attendances_same_school();--> statement-breakpoint

CREATE FUNCTION students_keep_school_links() RETURNS trigger AS $$
BEGIN
  IF NEW.assigned_group_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM intervention_groups g
    WHERE g.id = NEW.assigned_group_id AND g.school_id IS DISTINCT FROM NEW.school_id
  ) THEN
    RAISE EXCEPTION 'students % is assigned to a group at another school', NEW.id
      USING ERRCODE = 'check_violation';
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.school_id IS DISTINCT FROM OLD.school_id AND EXISTS (
    SELECT 1
    FROM student_attendances a
    JOIN intervention_sessions sess ON sess.id = a.session_id
    WHERE a.student_id = NEW.id AND sess.school_id IS DISTINCT FROM NEW.school_id
  ) THEN
    RAISE EXCEPTION 'students % has attendance at a session in another school', NEW.id
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

CREATE TRIGGER students_keep_school_links
BEFORE INSERT OR UPDATE OF school_id, assigned_group_id ON students
FOR EACH ROW EXECUTE FUNCTION students_keep_school_links();--> statement-breakpoint

CREATE FUNCTION intervention_sessions_keep_attendance_school() RETURNS trigger AS $$
BEGIN
  IF NEW.school_id IS DISTINCT FROM OLD.school_id AND EXISTS (
    SELECT 1
    FROM student_attendances a
    JOIN students s ON s.id = a.student_id
    WHERE a.session_id = NEW.id AND s.school_id IS DISTINCT FROM NEW.school_id
  ) THEN
    RAISE EXCEPTION 'intervention_sessions % has attendance for a student at another school', NEW.id
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

CREATE TRIGGER intervention_sessions_keep_attendance_school
BEFORE UPDATE OF school_id ON intervention_sessions
FOR EACH ROW EXECUTE FUNCTION intervention_sessions_keep_attendance_school();--> statement-breakpoint

CREATE FUNCTION intervention_groups_keep_leader_and_students() RETURNS trigger AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM fellows f
    JOIN schools sc ON sc.id = NEW.school_id
    WHERE f.id = NEW.leader_id AND f.hub_id IS DISTINCT FROM sc.hub_id
  ) THEN
    RAISE EXCEPTION 'intervention_groups % is led by a fellow from another hub', NEW.id
      USING ERRCODE = 'check_violation';
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.school_id IS DISTINCT FROM OLD.school_id AND EXISTS (
    SELECT 1 FROM students s
    WHERE s.assigned_group_id = NEW.id AND s.school_id IS DISTINCT FROM NEW.school_id
  ) THEN
    RAISE EXCEPTION 'intervention_groups % has a student from another school', NEW.id
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

CREATE TRIGGER intervention_groups_keep_leader_and_students
BEFORE INSERT OR UPDATE OF leader_id, school_id ON intervention_groups
FOR EACH ROW EXECUTE FUNCTION intervention_groups_keep_leader_and_students();--> statement-breakpoint

CREATE FUNCTION fellows_keep_hub_and_supervisor() RETURNS trigger AS $$
BEGIN
  IF NEW.supervisor_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM supervisors s
    WHERE s.id = NEW.supervisor_id AND s.implementer_id IS DISTINCT FROM NEW.implementer_id
  ) THEN
    RAISE EXCEPTION 'fellows % has a supervisor from another implementer', NEW.id
      USING ERRCODE = 'check_violation';
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.hub_id IS DISTINCT FROM OLD.hub_id AND EXISTS (
    SELECT 1
    FROM intervention_groups g
    JOIN schools sc ON sc.id = g.school_id
    WHERE g.leader_id = NEW.id AND sc.hub_id IS DISTINCT FROM NEW.hub_id
  ) THEN
    RAISE EXCEPTION 'fellows % leads a group in another hub', NEW.id
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

CREATE TRIGGER fellows_keep_hub_and_supervisor
BEFORE INSERT OR UPDATE OF hub_id, supervisor_id, implementer_id ON fellows
FOR EACH ROW EXECUTE FUNCTION fellows_keep_hub_and_supervisor();--> statement-breakpoint

CREATE FUNCTION supervisors_keep_hub_implementer() RETURNS trigger AS $$
BEGIN
  IF NEW.hub_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM hubs h
    WHERE h.id = NEW.hub_id AND h.implementer_id IS DISTINCT FROM NEW.implementer_id
  ) THEN
    RAISE EXCEPTION 'supervisors % is in a hub of another implementer', NEW.id
      USING ERRCODE = 'check_violation';
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.implementer_id IS DISTINCT FROM OLD.implementer_id AND EXISTS (
    SELECT 1 FROM fellows f
    WHERE f.supervisor_id = NEW.id AND f.implementer_id IS DISTINCT FROM NEW.implementer_id
  ) THEN
    RAISE EXCEPTION 'supervisors % still supervises a fellow of another implementer', NEW.id
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

CREATE TRIGGER supervisors_keep_hub_implementer
BEFORE INSERT OR UPDATE OF hub_id, implementer_id ON supervisors
FOR EACH ROW EXECUTE FUNCTION supervisors_keep_hub_implementer();--> statement-breakpoint

CREATE FUNCTION hubs_keep_supervisor_implementer() RETURNS trigger AS $$
BEGIN
  IF NEW.implementer_id IS DISTINCT FROM OLD.implementer_id AND EXISTS (
    SELECT 1 FROM supervisors s
    WHERE s.hub_id = NEW.id AND s.implementer_id IS DISTINCT FROM NEW.implementer_id
  ) THEN
    RAISE EXCEPTION 'hubs % still has a supervisor of another implementer', NEW.id
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

CREATE TRIGGER hubs_keep_supervisor_implementer
BEFORE UPDATE OF implementer_id ON hubs
FOR EACH ROW EXECUTE FUNCTION hubs_keep_supervisor_implementer();--> statement-breakpoint

-- Deferred so a transaction can move the school and then the fellows who lead its groups. The
-- school row is already updated when those fellow writes run.
CREATE FUNCTION schools_keep_group_leader_hub() RETURNS trigger AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM intervention_groups g
    JOIN fellows f ON f.id = g.leader_id
    WHERE g.school_id = NEW.id AND f.hub_id IS DISTINCT FROM NEW.hub_id
  ) THEN
    RAISE EXCEPTION 'schools % has a group led from another hub', NEW.id
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

CREATE CONSTRAINT TRIGGER schools_keep_group_leader_hub
AFTER UPDATE OF hub_id ON schools
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION schools_keep_group_leader_hub();
