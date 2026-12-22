"""events job stages and who people are

Revision ID: 3caa28280839
Revises: b5911df6f501
Create Date: 2026-12-22 07:39:00.777984+00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '3caa28280839'
down_revision: Union[str, Sequence[str], None] = 'b5911df6f501'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


# What the team reads (docs/database/README.md, Reading it): counts and dates by an internal id, for the accounts that
# agreed (preferences.usage_events). No name, email or anything written. Changing one is a new migration.
VIEWS = """
CREATE SCHEMA analytics;

CREATE VIEW analytics.people AS
SELECT u.id AS person, u.created_at AS joined_at, date_trunc('week', u.created_at)::date AS joined_week,
       created.props->>'method' AS signed_up_with, created.props->>'came_from' AS came_from,
       u.language, u.career_stage, u.disabled_at IS NOT NULL AS deleted, u.onboarded_at,
       (SELECT min(created_at) FROM experiences WHERE user_id = u.id) AS first_experience_at,
       (SELECT min(created_at) FROM resumes WHERE user_id = u.id) AS first_resume_at,
       (SELECT min(created_at) FROM events WHERE user_id = u.id AND name = 'resume.downloaded') AS first_pdf_at
FROM users u
LEFT JOIN LATERAL (SELECT props FROM events WHERE user_id = u.id AND name = 'account.created' LIMIT 1) created ON true
WHERE u.preferences->>'usage_events' = 'true';

CREATE VIEW analytics.activation AS
SELECT joined_week, count(*) AS people, count(first_experience_at) AS added_experience,
       count(first_resume_at) AS made_a_resume, count(first_pdf_at) AS got_a_pdf,
       percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM first_resume_at - joined_at) / 60) AS median_minutes_to_resume,
       percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM first_pdf_at - joined_at) / 60) AS median_minutes_to_pdf
FROM analytics.people GROUP BY joined_week;

-- of the people who joined that week, how many came back in their 1st, 2nd, 4th and 8th week after it.
-- Only people whose week is over count, so a young cohort isn't read as people leaving
CREATE VIEW analytics.retention AS
SELECT p.joined_week, w.week, count(*) AS people, count(*) FILTER (WHERE EXISTS (
         SELECT FROM events e WHERE e.user_id = p.person AND e.name = 'visit'
           AND e.created_at >= p.joined_at + w.week * interval '7 days'
           AND e.created_at < p.joined_at + (w.week + 1) * interval '7 days')) AS came_back
FROM analytics.people p CROSS JOIN (VALUES (1), (2), (4), (8)) w(week)
WHERE p.joined_at + (w.week + 1) * interval '7 days' <= now()
GROUP BY p.joined_week, w.week;

CREATE VIEW analytics.ai_quality AS
SELECT c.purpose, c.model, c.prompt_version, count(*) AS calls, count(*) FILTER (WHERE c.status = 'failed') AS failed,
       percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM c.finished_at - c.started_at)) AS median_seconds,
       count(*) FILTER (WHERE s.shown) AS suggested, count(*) FILTER (WHERE s.added) AS added,
       count(*) FILTER (WHERE s.edited) AS edited_first, count(*) FILTER (WHERE s.undone) AS undone
FROM ai_calls c
LEFT JOIN (SELECT ai_call_id, bool_or(name = 'suggestion.shown') AS shown, bool_or(name = 'suggestion.added') AS added,
                  bool_or(name = 'suggestion.added' AND props->>'edited' = 'true') AS edited,
                  bool_or(name = 'suggestion.undone') AS undone
           FROM events WHERE name LIKE 'suggestion.%' GROUP BY ai_call_id) s ON s.ai_call_id = c.id
GROUP BY c.purpose, c.model, c.prompt_version;

-- person is null for a visitor, someone who didn't agree, and any call older than 90 days
CREATE VIEW analytics.ai_cost AS
SELECT date_trunc('month', c.started_at)::date AS month, c.purpose, c.model, p.person, count(*) AS calls,
       sum(c.input_tokens) AS input_tokens, sum(c.output_tokens) AS output_tokens, sum(c.cost_usd) AS cost_usd
FROM ai_calls c LEFT JOIN analytics.people p ON p.person = c.user_id
GROUP BY 1, 2, 3, 4;

CREATE VIEW analytics.outcomes AS
SELECT sent.tailored, count(*) AS applied, count(*) FILTER (WHERE sent.heard) AS interviewed,
       count(*) FILTER (WHERE sent.stage = 'offer') AS offers, count(*) FILTER (WHERE sent.stage = 'rejected') AS rejected
FROM (SELECT j.stage, EXISTS (SELECT FROM resumes r WHERE r.job_posting_id = j.id) AS tailored,
             j.stage IN ('interviewing', 'offer') OR EXISTS (
               SELECT FROM events e WHERE e.user_id = j.user_id AND e.entity_id = j.id AND e.name = 'job.stage_changed'
                 AND e.props->>'to' IN ('interviewing', 'offer')) AS heard
      FROM job_postings j JOIN analytics.people p ON p.person = j.user_id
      WHERE j.applied_on IS NOT NULL) sent
GROUP BY sent.tailored;

-- a skill fewer than 10 people were asked for stays out: it could point at one of them
CREATE VIEW analytics.demand AS
SELECT lower(k.skill) AS skill, count(DISTINCT j.user_id) AS people, count(*) AS jobs,
       count(DISTINCT j.user_id) FILTER (WHERE NOT j.fit->'met' ? k.skill) AS people_missing_it
FROM job_postings j JOIN analytics.people p ON p.person = j.user_id
CROSS JOIN LATERAL jsonb_array_elements_text(j.keywords) k(skill)
WHERE jsonb_typeof(j.fit->'met') = 'array'
GROUP BY lower(k.skill) HAVING count(DISTINCT j.user_id) >= 10;
"""


def upgrade() -> None:
    """Upgrade schema."""
    # ### commands auto generated by Alembic - please adjust! ###
    op.create_table('events',
    sa.Column('user_id', sa.Uuid(), nullable=True),
    sa.Column('session_id', sa.Uuid(), nullable=True),
    sa.Column('source', sa.Text(), nullable=False),
    sa.Column('name', sa.Text(), nullable=False),
    sa.Column('entity_type', sa.Text(), nullable=True),
    sa.Column('entity_id', sa.Uuid(), nullable=True),
    sa.Column('ai_call_id', sa.Uuid(), nullable=True),
    sa.Column('props', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('id', sa.Uuid(), nullable=False),
    sa.CheckConstraint("source IN ('web', 'extension', 'mcp')", name='ck_events_source'),
    sa.ForeignKeyConstraint(['ai_call_id'], ['ai_calls.id'], ondelete='SET NULL'),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_events_ai_call_id'), 'events', ['ai_call_id'], unique=False)
    op.create_index('ix_events_created', 'events', ['created_at'], unique=False)
    op.create_index('ix_events_name_created', 'events', ['name', 'created_at'], unique=False)
    op.create_index('ix_events_user_created', 'events', ['user_id', 'created_at'], unique=False)
    op.add_column('job_postings', sa.Column('stage', sa.Text(), server_default='saved', nullable=False))
    op.add_column('job_postings', sa.Column('stage_on', sa.Date(), nullable=True))
    op.add_column('resumes', sa.Column('origin', sa.Text(), nullable=True))
    op.add_column('resumes', sa.Column('ai_call_id', sa.Uuid(), nullable=True))
    op.create_index(op.f('ix_resumes_ai_call_id'), 'resumes', ['ai_call_id'], unique=False)
    op.create_foreign_key('resumes_ai_call_id_fkey', 'resumes', 'ai_calls', ['ai_call_id'], ['id'], ondelete='SET NULL')
    op.add_column('users', sa.Column('career_stage', sa.Text(), nullable=True))
    op.add_column('users', sa.Column('target_role', sa.Text(), nullable=True))
    # ### end Alembic commands ###
    # autogenerate doesn't see checks on tables that exist; dropping the columns drops them
    op.create_check_constraint("ck_users_career_stage", "users", "career_stage IN ('student', 'graduating', 'junior', 'experienced')")
    op.create_check_constraint("ck_job_postings_stage", "job_postings",
                               "stage IN ('saved', 'applied', 'interviewing', 'offer', 'rejected', 'withdrawn')")
    op.create_check_constraint("ck_resumes_origin", "resumes", "origin IN ('ai', 'user', 'mcp', 'restore', 'duplicate')")
    # closes Supabase's own API to it (see 951290f146a3); that API serves `public` only, so never `analytics`
    op.execute("ALTER TABLE events ENABLE ROW LEVEL SECURITY")
    op.execute("UPDATE job_postings SET stage = 'applied', stage_on = applied_on WHERE applied_on IS NOT NULL")
    op.execute(VIEWS)


def downgrade() -> None:
    """Downgrade schema."""
    op.execute("DROP SCHEMA analytics CASCADE")
    # ### commands auto generated by Alembic - please adjust! ###
    op.drop_column('users', 'target_role')
    op.drop_column('users', 'career_stage')
    op.drop_constraint('resumes_ai_call_id_fkey', 'resumes', type_='foreignkey')
    op.drop_index(op.f('ix_resumes_ai_call_id'), table_name='resumes')
    op.drop_column('resumes', 'ai_call_id')
    op.drop_column('resumes', 'origin')
    op.drop_column('job_postings', 'stage_on')
    op.drop_column('job_postings', 'stage')
    op.drop_index('ix_events_user_created', table_name='events')
    op.drop_index('ix_events_name_created', table_name='events')
    op.drop_index('ix_events_created', table_name='events')
    op.drop_index(op.f('ix_events_ai_call_id'), table_name='events')
    op.drop_table('events')
    # ### end Alembic commands ###
