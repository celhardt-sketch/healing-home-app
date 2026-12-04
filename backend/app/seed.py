"""Seed the database with content from The Healing Home Approach old app.

This ensures all content is editable from the Admin Dashboard.
Only seeds tables that are empty — won't overwrite user edits.
"""

from .database import get_db
from .article_seed_data import ARTICLES_V2


def seed_all_content() -> None:
    """Seed all content tables if they are empty."""
    _seed_first_aid_cards()
    _reseed_scripts_v2()
    _seed_scripts()
    _seed_articles()
    _reseed_articles_v2()
    _reseed_articles_v3_no_emdash()
    _reseed_articles_v4_reshape()
    _seed_crisis_steps()
    _seed_try_again_steps()
    _seed_pages()


def _reseed_articles_v2() -> None:
    """Upgrade Learning Library articles to rich, DB-driven content.

    Adds Key Takeaways, References, and structured (markdown) body to the
    existing seeded articles so they render fully from the database and are
    editable from the admin dashboard. Runs once: skipped after any article
    has key_takeaways populated, which preserves later admin edits.
    """
    with get_db() as conn:
        row = conn.execute(
            "SELECT COUNT(*) AS c FROM articles "
            "WHERE key_takeaways IS NOT NULL AND key_takeaways != ''"
        ).fetchone()
        if row["c"] > 0:
            return

        # Articles were never editable before this upgrade, so the existing rows
        # are seed-only. Replace them wholesale with the rich versions.
        conn.execute("DELETE FROM articles")
        for a in ARTICLES_V2:
            conn.execute(
                """INSERT INTO articles
                   (title, content, summary, category, age_group, author,
                    key_takeaways, further_reading, sort_order, active)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)""",
                (
                    a["title"], a["content"], a["summary"], a["category"],
                    a["age_group"], a["author"], a["key_takeaways"],
                    a["further_reading"], a["sort_order"],
                ),
            )
        conn.commit()


def _reseed_articles_v3_no_emdash() -> None:
    """Replace em dashes in Learning Library articles with natural punctuation.

    The earlier reseed ran once, so cleaning the source file alone does not touch
    rows already in the database. This applies the cleaned content per row, but
    only to rows that still contain an em dash, so any later admin edits without
    em dashes are left untouched. Idempotent: once no article contains an em dash,
    this does nothing.
    """
    fields = ("content", "summary", "key_takeaways", "further_reading")
    with get_db() as conn:
        for a in ARTICLES_V2:
            existing = conn.execute(
                "SELECT id, content, summary, key_takeaways, further_reading "
                "FROM articles WHERE title = ?",
                (a["title"],),
            ).fetchone()
            if not existing:
                continue
            has_emdash = any("\u2014" in (existing[f] or "") for f in fields)
            if not has_emdash:
                continue
            conn.execute(
                """UPDATE articles
                   SET content = ?, summary = ?, key_takeaways = ?, further_reading = ?
                   WHERE id = ?""",
                (
                    a["content"], a["summary"], a["key_takeaways"],
                    a["further_reading"], existing["id"],
                ),
            )
        conn.commit()


_RESHAPE_PHRASES = (
    ("Why this rewires the brain over time", "Why this can help reshape the brain over time"),
    ("begin to rewire the brain", "begin to reshape the brain"),
)


def _reseed_articles_v4_reshape() -> None:
    """Replace stored 'rewire' phrases with 'reshape'.

    Editing the seed files does not touch articles already in the database.
    This updates only those exact phrases, and only on rows that still contain
    them, so other admin edits stay as they are.
    """
    fields = ("content", "summary", "key_takeaways", "further_reading")
    with get_db() as conn:
        pending = conn.execute(
            "SELECT COUNT(*) AS c FROM articles "
            "WHERE content LIKE '%rewire%' OR summary LIKE '%rewire%' "
            "OR key_takeaways LIKE '%rewire%' OR further_reading LIKE '%rewire%'"
        ).fetchone()
        if pending["c"] == 0:
            return
        rows = conn.execute(
            "SELECT id, content, summary, key_takeaways, further_reading FROM articles"
        ).fetchall()
        for row in rows:
            changed: dict[str, str] = {}
            for field in fields:
                original = row[field] or ""
                updated = original
                for old, new in _RESHAPE_PHRASES:
                    updated = updated.replace(old, new)
                if updated != original:
                    changed[field] = updated
            if not changed:
                continue
            assignments = ", ".join(f"{name} = ?" for name in changed)
            conn.execute(
                f"UPDATE articles SET {assignments} WHERE id = ?",
                [*changed.values(), row["id"]],
            )
        conn.commit()


def _table_is_empty(table: str) -> bool:
    with get_db() as conn:
        row = conn.execute(f"SELECT COUNT(*) as cnt FROM {table}").fetchone()
        return row["cnt"] == 0


def _seed_first_aid_cards() -> None:
    """Seed First Aid Cards — behavior-specific crisis cards + caregiver tools."""
    if not _table_is_empty("first_aid_cards"):
        return

    cards = [
        {
            "title": 'When Hands Are Not Safe',
            "content": 'Observable Behavior: The child is hitting, kicking, throwing objects, or attempting to hurt others during emotional overwhelm.Trauma-Informed Explanation:This is not misbehavior. This may be a nervous system in survival mode.Young children with trauma histories often experience big feelings as physical danger. Their bodies react before their thinking brain can come online. Aggression at this age is usually a signal of fear, loss of control, or sensory overload, not intent to harm.Caregiver Response:Your job is not to teach a lesson in this moment.Your job is to restore safety and regulation — first for yourself, then for the child.\nBefore you act, remember: your calm presence is the intervention. You do not need to fix this moment. Be near, but respect the child\'s need for space. Let them know you are there without crowding them.Step-by-Step Actions:\nPause and lower your own voice and body posture.\nMove close enough to protect, not to threaten.\nState the boundary simply: "I won\'t let you hurt me or anyone else."\nBlock unsafe movement calmly if needed.\nStay present until the child\'s body begins to settle.What NOT To Do:• Do not lecture or ask "why"• Do not threaten consequences• Do not match intensity• Do not isolate the child as punishmentRepair Guidance:Once calm returns, reconnect first. Name safety before behavior.Later, during a calm moment, you can practice safer ways to release big feelings.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If aggression escalates to weapons, serious injury risk, or you feel unable to maintain safety, pause app use and seek immediate outside support.',
            "age_group": 'Ages 4-6',
            "category": 'Aggression',
            "sort_order": 1,
            "active": 1,
        },
        {
            "title": 'When Everything Is a No',
            "content": 'Observable Behavior: The child refuses to move, speak, participate, or comply. They may appear frozen, withdrawn, or defiant but disengaged.Trauma-Informed Explanation:This may be a freeze response, not defiance.For children with trauma, refusal may be the body\'s way of avoiding overwhelm or perceived failure. The child\'s nervous system may have decided that stopping is safer than trying.Caregiver Response:Reduce pressure. Increase safety.Regulation comes before cooperation.\nYour job right now is simply to be with your child. You do not need to talk them out of it or rush them through it. Sit nearby at their comfort level. Let your presence say: "I am here. You are not alone in this."Step-by-Step Actions:\nLower demands temporarily.\nUse calm, neutral language.\nOffer limited choices instead of commands.\nStay nearby without hovering.\nRevisit expectations later, not now.What NOT To Do:• Do not force compliance• Do not escalate consequences• Do not shame or label• Do not interpret refusal as manipulation in the momentRepair Guidance:Later, acknowledge how hard it felt. Collaborate on a plan for next time when the body feels safer.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If refusal is accompanied by expressions of hopelessness or self-harm, stop app use and contact the child\'s mental health professional.',
            "age_group": 'Ages 7-10',
            "category": 'Shutdown / Refusal',
            "sort_order": 2,
            "active": 1,
        },
        {
            "title": 'When the Door Becomes the Battlefield',
            "content": 'Observable Behavior: The child refuses to attend school, becomes emotionally escalated in the morning, or shuts down when school is mentioned.Trauma-Informed Explanation:School can activate threat responses related to loss of control, social danger, or past failures. Avoidance may be about emotional safety, not laziness or defiance.Caregiver Response:Separate the fear from the expectation.You can hold empathy without giving up structure.Step-by-Step Actions:\nAcknowledge distress without debating it.\nKeep your voice calm and steady.\nAvoid power struggles.\nFocus on the next small step, not the whole day.\nCommunicate expectations clearly but gently.What NOT To Do:• Do not argue facts while emotions are high• Do not threaten long-term consequences• Do not frame attendance as a moral failureRepair Guidance:During a calm time, explore what school represents emotionally. Problem-solve collaboratively and involve the child\'s support team as needed.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If school refusal includes panic, self-harm language, or total shutdown, escalate to the child\'s therapist for guidance.',
            "age_group": 'Ages 11-13',
            "category": 'School Refusal',
            "sort_order": 3,
            "active": 1,
        },
        {
            "title": "You Don't Love Me",
            "content": 'Observable Behavior: The teen says statements like "You don\'t care," "I don\'t matter," or "You\'re just like everyone else."Trauma-Informed Explanation:This may be an attachment test, not a belief.Teens with disrupted attachment may push closeness away to see if connection survives. Words are used as armor.\nRemember: What may look like "attention-seeking" behavior is almost always attachment-seeking. The child is asking, "Do I still matter to you?"Caregiver Response:Do not defend yourself.Do not argue facts.Stay grounded and emotionally present.\nBe present without pressure. Your child needs to know you are there, but they may not be ready for closeness yet. Stay available at whatever distance feels safe to them. Your steady presence speaks louder than words.Step-by-Step Actions:\nRegulate your own emotional response.\nRespond to the feeling, not the accusation.\nKeep boundaries steady.\nStay available without chasing.What NOT To Do:• Do not explain all the ways you care• Do not demand reassurance back• Do not withdraw emotionallyRepair Guidance:Later, name the pattern gently. Reinforce that conflict does not equal abandonment.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If statements escalate into threats of self-harm, pause app use and follow crisis protocols.',
            "age_group": 'Ages 14-18',
            "category": 'Attachment Protest',
            "sort_order": 4,
            "active": 1,
        },
        {
            "title": 'When Sexual Behavior Shows Up',
            "content": 'Observable Behavior: The child engages in sexualized talk, touch, curiosity, or play that feels developmentally concerning or inappropriate.Trauma-Informed Explanation:Sexual behavior in children with trauma histories may be about exposure, confusion, regulation, or seeking control, not sexual intent.It does not automatically mean new abuse is occurring — but it does mean the child needs calm adult guidance, safety, and clear boundaries.Caregiver Response:Stay calm. Your reaction teaches more than your words.You are responsible for boundaries, not interrogation.Step-by-Step Actions:\nPause and regulate yourself before responding.\nStop the behavior calmly and clearly.\nState the boundary without shame.\nRedirect to a safe activity.\nIncrease supervision as needed.What NOT To Do:• Do not panic or overreact• Do not shame or scold• Do not question the child for details• Do not assume intentRepair Guidance:Later, during calm time, provide simple, clear education about body safety and rules. Reinforce that the child is not "bad," but that some behaviors are not safe or allowed.Safety Limits:If behaviors are persistent, coercive, or escalate in intensity, consult the child\'s therapist immediately for guidance.',
            "age_group": 'Ages 7-10',
            "category": 'Sexual Behavior',
            "sort_order": 5,
            "active": 1,
        },
        {
            "title": 'When Sexual Behavior Is Used for Control or Dopamine',
            "content": 'Observable Behavior: Sexualized behaviors, jokes, or boundary-pushing appear during stress, boredom, or conflict, especially after limits are set.Trauma-Informed Explanation:For some tweens, sexual behavior functions as dopamine-seeking, control-seeking, or shock value, especially in children with trauma or ADHD.This may be about regulation and power, not sexuality itself.Caregiver Response:Hold boundaries without shaming.You can be calm and firm at the same time.Step-by-Step Actions:\nStop the behavior immediately and clearly.\nName the boundary without moralizing.\nReduce audience and stimulation.\nRedirect toward movement or grounding.\nMake a note to address consequences later during calm time.What NOT To Do:• Do not lecture in the moment• Do not argue intent• Do not threaten consequences during dysregulation• Do not ignore repeated behaviorRepair Guidance:In calm time, discuss why boundaries exist and what natural consequences apply. Emphasize learning, not punishment.Safety Limits:If behavior involves others, secrecy, or escalation, pause app use and involve the treating professional.',
            "age_group": 'Ages 11-13',
            "category": 'Sexual Behavior',
            "sort_order": 6,
            "active": 1,
        },
        {
            "title": "When Siblings Are at Each Other's Throats",
            "content": 'Observable Behavior: Frequent fighting, physical altercations, yelling, or chaos between siblings that escalates quickly.Trauma-Informed Explanation:Competition for connection, safety, and resources can overwhelm a young child\'s regulation. What may look like fighting over toys or space is often an attachment question: "Do I still matter? Am I safe here? Is there enough love for me too?" Trauma and ADHD-related impulsivity can intensify these moments.Caregiver Response:Your role is to stabilize the system, not referee fairness in the moment.Step-by-Step Actions:\nSeparate bodies if needed for safety.\nLower stimulation and noise.\nAvoid assigning blame during escalation.\nRegulate first; problem-solve later.\nReduce demands temporarily.\nAfter things are calm, check in with each child individually. Ask: "How are you feeling about things in our family right now?" Sometimes sibling conflict is really about needing reassurance that there is enough love and attention for everyone.What NOT To Do:• Do not force apologies in the moment• Do not compare children• Do not determine "who started it" during chaosRepair Guidance:Later, address patterns, not incidents. Look at routines, transitions, attention balance, and sensory needs.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If sibling aggression becomes chronic or dangerous, involve the children\'s care team for support planning.',
            "age_group": 'Ages 4-6',
            "category": 'Sibling Conflict',
            "sort_order": 7,
            "active": 1,
        },
        {
            "title": "When Siblings Are at Each Other's Throats",
            "content": 'Observable Behavior: Frequent fighting, physical altercations, yelling, or chaos between siblings that escalates quickly.Trauma-Informed Explanation:Competition for connection, safety, and resources can overwhelm regulation. What may look like rivalry or aggression is often an attachment question: "Do I still matter? Is there enough love for me too?" Children from hard places may have learned that resources (including caregiver attention and affection) are scarce, making sibling relationships feel threatening. Trauma and ADHD-related impulsivity can intensify these moments.Caregiver Response:Your role is to stabilize the system, not referee fairness in the moment.Step-by-Step Actions:\nSeparate bodies if needed for safety.\nLower stimulation and noise.\nAvoid assigning blame during escalation.\nRegulate first; problem-solve later.\nReduce demands temporarily.\nAfter things are calm, check in with each child individually. Ask: "How are you feeling about things in our family right now?" Sometimes sibling conflict is really about needing reassurance that there is enough love and attention for everyone.What NOT To Do:• Do not force apologies in the moment• Do not compare children• Do not determine "who started it" during chaosRepair Guidance:Later, address patterns, not incidents. Look at routines, transitions, attention balance, and sensory needs.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If sibling aggression becomes chronic or dangerous, involve the children\'s care team for support planning.',
            "age_group": 'Ages 7-10',
            "category": 'Sibling Conflict',
            "sort_order": 8,
            "active": 1,
        },
        {
            "title": 'When Conflict Is Fueled by ADHD and Dopamine-Seeking',
            "content": 'Observable Behavior: Provoking, teasing, pushing buttons, escalating conflict for reaction or stimulation.Trauma-Informed Explanation:Some brains seek stimulation, and in stressed family systems, conflict can become a source of activation, especially when structure or connection is lacking. But there is often an attachment layer underneath: conflict may be the child\'s way of seeking proximity, testing whether they still matter, or answering the question "Will you still show up for me even when I\'m difficult?" Both the neurological need for stimulation and the relational need for connection may be driving the behavior.Caregiver Response:Remove the reward. Regulate the system.Step-by-Step Actions:\nInterrupt calmly and consistently.\nReduce audience and engagement.\nRedirect toward movement or focus-based activity.\nPlan natural consequences for later.\nIncrease proactive structure.\nAfter things are calm, check in with each child individually. Ask: "How are you feeling about things in our family right now?" Sometimes sibling conflict is really about needing reassurance that there is enough love and attention for everyone.What NOT To Do:• Do not engage emotionally• Do not escalate power struggles• Do not assume malicious intentRepair Guidance:In calm time, teach awareness of stimulation-seeking and help the teen identify healthier outlets.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If conflict escalates into violence or emotional cruelty, escalate to professional support.',
            "age_group": 'Ages 11-13',
            "category": 'Sibling Conflict',
            "sort_order": 9,
            "active": 1,
        },
        {
            "title": 'When Conflict Is Fueled by ADHD and Dopamine-Seeking',
            "content": 'Observable Behavior: Provoking, teasing, pushing buttons, escalating conflict for reaction or stimulation.Trauma-Informed Explanation:Some brains seek stimulation, and in stressed family systems, conflict can become a source of activation, especially when structure or connection is lacking. But there is often an attachment layer underneath: conflict may be the teen\'s way of seeking proximity, testing whether they still matter, or answering the question "Will you still show up for me even when I\'m difficult?" Both the neurological need for stimulation and the relational need for connection may be driving the behavior.Caregiver Response:Remove the reward. Regulate the system.Step-by-Step Actions:\nInterrupt calmly and consistently.\nReduce audience and engagement.\nRedirect toward movement or focus-based activity.\nPlan natural consequences for later.\nIncrease proactive structure.\nAfter things are calm, check in with each child individually. Ask: "How are you feeling about things in our family right now?" Sometimes sibling conflict is really about needing reassurance that there is enough love and attention for everyone.What NOT To Do:• Do not engage emotionally• Do not escalate power struggles• Do not assume malicious intentRepair Guidance:In calm time, teach awareness of stimulation-seeking and help the teen identify healthier outlets.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If conflict escalates into violence or emotional cruelty, escalate to professional support.',
            "age_group": 'Ages 14-18',
            "category": 'Sibling Conflict',
            "sort_order": 10,
            "active": 1,
        },
        {
            "title": 'When the Story Keeps Changing',
            "content": 'Observable Behavior: Inconsistent stories, denial of obvious facts, attempts to control outcomes through deception.Trauma-Informed Explanation:For traumatized teens, lying may be a survival strategy, learned in unsafe environments. It protects against perceived threat, shame, or loss of control.Caregiver Response:Stay grounded. Stay factual. Stay hopeful.\nBefore addressing the lie, be with your child in whatever fear drove it. The truth will come more easily when they feel safe enough to be honest. Your calm, non-reactive presence creates that safety.Step-by-Step Actions:\nRegulate your emotional response.\nState observed facts calmly.\nAvoid debate during dysregulation.\nPause consequences until calm time.\nReinforce that truth builds trust over time.What NOT To Do:• Do not trap the teen in contradictions• Do not shame• Do not demand confessionsRepair Guidance:Later, discuss natural consequences and the long-term impact of trust. Emphasize belief in the teen\'s ability to grow and choose differently.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If lying involves safety risks or false allegations, consult the treating professional immediately.',
            "age_group": 'Ages 11-13',
            "category": 'Survival Strategies ("Manipulation")',
            "sort_order": 11,
            "active": 1,
        },
        {
            "title": 'When the Story Keeps Changing',
            "content": 'Observable Behavior: Inconsistent stories, denial of obvious facts, attempts to control outcomes through deception.Trauma-Informed Explanation:For traumatized teens, lying may be a survival strategy, learned in unsafe environments. It protects against perceived threat, shame, or loss of control.Caregiver Response:Stay grounded. Stay factual. Stay hopeful.\nBefore addressing the lie, be with your child in whatever fear drove it. The truth will come more easily when they feel safe enough to be honest. Your calm, non-reactive presence creates that safety.Step-by-Step Actions:\nRegulate your emotional response.\nState observed facts calmly.\nAvoid debate during dysregulation.\nPause consequences until calm time.\nReinforce that truth builds trust over time.What NOT To Do:• Do not trap the teen in contradictions• Do not shame• Do not demand confessionsRepair Guidance:Later, discuss natural consequences and the long-term impact of trust. Emphasize belief in the teen\'s ability to grow and choose differently.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If lying involves safety risks or false allegations, consult the treating professional immediately.',
            "age_group": 'Ages 14-18',
            "category": 'Survival Strategies ("Manipulation")',
            "sort_order": 12,
            "active": 1,
        },
        {
            "title": 'When Your Teen Disappears Emotionally',
            "content": 'Observable Behavior: Withdrawal, silence, refusal to engage, emotional flatness after conflict or stress.Trauma-Informed Explanation:Shutdown is a protective response, not indifference. Teens often retreat when they feel overwhelmed, ashamed, or powerless.Caregiver Response:Respect space without abandoning connection.\nYour job right now is simply to be with your child. You do not need to talk them out of it or rush them through it. Sit nearby at their comfort level. Let your presence say: "I am here. You are not alone in this."Step-by-Step Actions:\nLower emotional intensity.\nState availability without pressure.\nMaintain routines.\nAvoid forcing conversation.\nRevisit later during calm time.What NOT To Do:• Do not chase• Do not lecture• Do not threaten consequences during shutdownRepair Guidance:Later, reflect together on what helps the teen feel safe enough to re-engage. Reinforce belief in their capacity to learn healthy coping.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If shutdown includes hopelessness or self-harm language, escalate immediately.',
            "age_group": 'Ages 14-18',
            "category": 'Shutdown / Refusal',
            "sort_order": 13,
            "active": 1,
        },
        {
            "title": 'When Things Get Broken',
            "content": 'Observable Behavior: Breaking objects, slamming doors, damaging property during emotional escalation.Trauma-Informed Explanation:Destruction may release intense internal pressure. It may be about externalizing overwhelm, not disrespect for property.\nBehavior that looks like it is "for attention" is often the child\'s way of asking: "Do I still matter? Will you still be here even when I do this?"Caregiver Response:Focus on safety now. Accountability comes later.Step-by-Step Actions:\nEnsure safety of people first.\nReduce access to breakable items if needed.\nStay calm and firm.\nPause consequences until calm time.What NOT To Do:• Do not lecture mid-crisis• Do not threaten punishment• Do not take behavior personallyRepair Guidance:In calm time, create natural consequences (repairing, cleaning, replacing). Emphasize responsibility paired with belief in growth.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If destruction escalates to dangerous behavior, seek outside support.',
            "age_group": 'Ages 7-10',
            "category": 'Destructive Behavior',
            "sort_order": 14,
            "active": 1,
        },
        {
            "title": 'When Things Get Broken',
            "content": 'Observable Behavior: Breaking objects, slamming doors, damaging property during emotional escalation.Trauma-Informed Explanation:Destruction may release intense internal pressure. It may be about externalizing overwhelm, not disrespect for property.\nBehavior that looks like it is "for attention" is often the child\'s way of asking: "Do I still matter? Will you still be here even when I do this?"Caregiver Response:Focus on safety now. Accountability comes later.Step-by-Step Actions:\nEnsure safety of people first.\nReduce access to breakable items if needed.\nStay calm and firm.\nPause consequences until calm time.What NOT To Do:• Do not lecture mid-crisis• Do not threaten punishment• Do not take behavior personallyRepair Guidance:In calm time, create natural consequences (repairing, cleaning, replacing). Emphasize responsibility paired with belief in growth.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If destruction escalates to dangerous behavior, seek outside support.',
            "age_group": 'Ages 11-13',
            "category": 'Destructive Behavior',
            "sort_order": 15,
            "active": 1,
        },
        {
            "title": 'When Things Get Broken',
            "content": 'Observable Behavior: Breaking objects, slamming doors, damaging property during emotional escalation.Trauma-Informed Explanation:Destruction may release intense internal pressure. It may be about externalizing overwhelm, not disrespect for property.\nBehavior that looks like it is "for attention" is often the child\'s way of asking: "Do I still matter? Will you still be here even when I do this?"Caregiver Response:Focus on safety now. Accountability comes later.Step-by-Step Actions:\nEnsure safety of people first.\nReduce access to breakable items if needed.\nStay calm and firm.\nPause consequences until calm time.What NOT To Do:• Do not lecture mid-crisis• Do not threaten punishment• Do not take behavior personallyRepair Guidance:In calm time, create natural consequences (repairing, cleaning, replacing). Emphasize responsibility paired with belief in growth.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If destruction escalates to dangerous behavior, seek outside support.',
            "age_group": 'Ages 14-18',
            "category": 'Destructive Behavior',
            "sort_order": 16,
            "active": 1,
        },
        {
            "title": 'When They Run',
            "content": 'Observable Behavior: The child bolts, runs away, hides, or attempts to leave the home or public space when overwhelmed.\nElopement is not a choice made by the thinking brain — it is a flight response made by a nervous system under threat.Trauma-Informed Explanation:Elopement is a fight / flight / freeze response — specifically, flight.When a child runs, hides, or bolts, their nervous system may have decided that escape is the safest option available. This is not planning, defiance, or manipulation. It may be a survival reflex driven by fear, overwhelm, or loss of perceived safety.\nYoung children with trauma histories often do not yet have the internal skills to pause, ask for help, or use words when stress spikes. Their bodies move before their thinking brains can catch up.Caregiver Response:Safety first. Teaching comes later.\nOnce your child is physically safe, resist the urge to lecture. Be near them. Let your presence communicate safety. The teaching can come later when both of you are regulated.Step-by-Step Actions:\nSecure immediate safety.\nUse minimal words and calm tone.\nAvoid chasing with intensity if unsafe.\nBring the child back to a regulated space.\nStay present until calm returns.What NOT To Do:• Do not lecture while dysregulated• Do not threaten consequences• Do not shame or frightenRepair Guidance:Later, identify triggers and practice safer escape plans (asking for space, going to a safe room).\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If elopement is frequent or places the child in danger, escalate to the care team.',
            "age_group": 'Ages 4-6',
            "category": 'Elopement',
            "sort_order": 17,
            "active": 1,
        },
        {
            "title": 'When They Run',
            "content": 'Observable Behavior: The child bolts, runs away, hides, or attempts to leave the home or public space when overwhelmed.\nElopement is not a choice made by the thinking brain — it is a flight response made by a nervous system under threat.Trauma-Informed Explanation:Elopement is a fight / flight / freeze response — specifically, flight.When a child runs, hides, or bolts, their nervous system may have decided that escape is the safest option available. This is not planning, defiance, or manipulation. It may be a survival reflex driven by fear, overwhelm, or loss of perceived safety.\nYoung children with trauma histories often do not yet have the internal skills to pause, ask for help, or use words when stress spikes. Their bodies move before their thinking brains can catch up.Caregiver Response:Safety first. Teaching comes later.\nOnce your child is physically safe, resist the urge to lecture. Be near them. Let your presence communicate safety. The teaching can come later when both of you are regulated.Step-by-Step Actions:\nSecure immediate safety.\nUse minimal words and calm tone.\nAvoid chasing with intensity if unsafe.\nBring the child back to a regulated space.\nStay present until calm returns.What NOT To Do:• Do not lecture while dysregulated• Do not threaten consequences• Do not shame or frightenRepair Guidance:Later, identify triggers and practice safer escape plans (asking for space, going to a safe room).\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If elopement is frequent or places the child in danger, escalate to the care team.',
            "age_group": 'Ages 7-10',
            "category": 'Elopement',
            "sort_order": 18,
            "active": 1,
        },
        {
            "title": 'When Leaving Feels Safer Than Staying',
            "content": 'Observable Behavior: The child threatens to leave, packs bags, sneaks out, or disappears emotionally or physically.\nElopement is not a choice made by the thinking brain — it is a flight response made by a nervous system under threat.Trauma-Informed Explanation:Elopement in older children and teens is still rooted in fight / flight / freeze — most often flight, even when it looks intentional. Leaving, threatening to leave, or emotionally disappearing can be the nervous system\'s way of escaping distress, shame, or loss of control.\nWhile teens may appear more deliberate, the underlying driver is often the same: the body may believe staying is unsafe. This response can also be reinforced over time if escape has previously reduced emotional pain or conflict.Caregiver Response:Stay calm. Stay grounded. Hold boundaries without escalating.\nOnce your child is physically safe, resist the urge to lecture. Be near them. Let your presence communicate safety. The teaching can come later when both of you are regulated.Step-by-Step Actions:\nState safety expectations clearly.\nAvoid power struggles.\nReduce emotional intensity.\nRevisit expectations later in calm time.What NOT To Do:• Do not chase emotionally• Do not threaten abandonment• Do not escalate consequences mid-crisisRepair Guidance:Later, collaborate on safety plans and boundaries that respect autonomy while protecting safety.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If the teen is missing or unsafe, follow emergency protocols immediately.',
            "age_group": 'Ages 11-13',
            "category": 'Elopement',
            "sort_order": 19,
            "active": 1,
        },
        {
            "title": 'When Leaving Feels Safer Than Staying',
            "content": 'Observable Behavior: The child threatens to leave, packs bags, sneaks out, or disappears emotionally or physically.\nElopement is not a choice made by the thinking brain — it is a flight response made by a nervous system under threat.Trauma-Informed Explanation:Elopement in older children and teens is still rooted in fight / flight / freeze — most often flight, even when it looks intentional. Leaving, threatening to leave, or emotionally disappearing can be the nervous system\'s way of escaping distress, shame, or loss of control.\nWhile teens may appear more deliberate, the underlying driver is often the same: the body may believe staying is unsafe. This response can also be reinforced over time if escape has previously reduced emotional pain or conflict.Caregiver Response:Stay calm. Stay grounded. Hold boundaries without escalating.\nOnce your child is physically safe, resist the urge to lecture. Be near them. Let your presence communicate safety. The teaching can come later when both of you are regulated.Step-by-Step Actions:\nState safety expectations clearly.\nAvoid power struggles.\nReduce emotional intensity.\nRevisit expectations later in calm time.What NOT To Do:• Do not chase emotionally• Do not threaten abandonment• Do not escalate consequences mid-crisisRepair Guidance:Later, collaborate on safety plans and boundaries that respect autonomy while protecting safety.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If the teen is missing or unsafe, follow emergency protocols immediately.',
            "age_group": 'Ages 14-18',
            "category": 'Elopement',
            "sort_order": 20,
            "active": 1,
        },
        {
            "title": 'When Nighttime Brings the Fear',
            "content": 'Observable Behavior: Fear, refusal to sleep, repeated calls, panic, or dysregulation at bedtime.Trauma-Informed Explanation:Night removes distraction. Trauma memories and fear often surface when the body slows down.Caregiver Response:Consistency and calm matter more than independence right now.\nSometimes the most powerful thing you can do at bedtime is simply be with your child in the hard feelings. You do not need to fix the fear. Sit with them. Let them feel your calm.Step-by-Step Actions:\nLower stimulation before bedtime.\nKeep routines predictable.\nUse a calm, reassuring presence.\nAvoid lengthy negotiations.What NOT To Do:• Do not shame fear• Do not force independence prematurely• Do not escalate consequencesRepair Guidance:During the day, practice regulation skills and talk about nighttime fears when calm.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If fear escalates into panic or hallucination-like experiences, consult the therapist.',
            "age_group": 'Ages 4-6',
            "category": 'Bedtime',
            "sort_order": 21,
            "active": 1,
        },
        {
            "title": 'When Nighttime Brings the Fear',
            "content": 'Observable Behavior: Fear, refusal to sleep, repeated calls, panic, or dysregulation at bedtime.Trauma-Informed Explanation:Night removes distraction. Trauma memories and fear often surface when the body slows down.Caregiver Response:Consistency and calm matter more than independence right now.\nSometimes the most powerful thing you can do at bedtime is simply be with your child in the hard feelings. You do not need to fix the fear. Sit with them. Let them feel your calm.Step-by-Step Actions:\nLower stimulation before bedtime.\nKeep routines predictable.\nUse a calm, reassuring presence.\nAvoid lengthy negotiations.What NOT To Do:• Do not shame fear• Do not force independence prematurely• Do not escalate consequencesRepair Guidance:During the day, practice regulation skills and talk about nighttime fears when calm.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If fear escalates into panic or hallucination-like experiences, consult the therapist.',
            "age_group": 'Ages 7-10',
            "category": 'Bedtime',
            "sort_order": 22,
            "active": 1,
        },
        {
            "title": 'When Sleep Feels Unsafe',
            "content": 'Observable Behavior: Insomnia, refusal to sleep, staying up all night, emotional flooding at bedtime.Trauma-Informed Explanation:Sleep reduces control. For some teens, this feels threatening rather than restful.Caregiver Response:Balance empathy with structure.\nSometimes the most powerful thing you can do at bedtime is simply be with your child in the hard feelings. You do not need to fix the fear. Sit with them. Let them feel your calm.Step-by-Step Actions:\nKeep expectations clear but flexible.\nReduce emotional pressure.\nEncourage grounding routines.\nAddress consequences later, not at night.What NOT To Do:• Do not argue logic at midnight• Do not shame avoidance• Do not catastrophize long-term impactRepair Guidance:Problem-solve together during the day. Emphasize learning healthier rhythms.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If sleep deprivation becomes severe, involve medical or mental health professionals.',
            "age_group": 'Ages 11-13',
            "category": 'Bedtime',
            "sort_order": 23,
            "active": 1,
        },
        {
            "title": 'When Sleep Feels Unsafe',
            "content": 'Observable Behavior: Insomnia, refusal to sleep, staying up all night, emotional flooding at bedtime.Trauma-Informed Explanation:Sleep reduces control. For some teens, this feels threatening rather than restful.Caregiver Response:Balance empathy with structure.\nSometimes the most powerful thing you can do at bedtime is simply be with your child in the hard feelings. You do not need to fix the fear. Sit with them. Let them feel your calm.Step-by-Step Actions:\nKeep expectations clear but flexible.\nReduce emotional pressure.\nEncourage grounding routines.\nAddress consequences later, not at night.What NOT To Do:• Do not argue logic at midnight• Do not shame avoidance• Do not catastrophize long-term impactRepair Guidance:Problem-solve together during the day. Emphasize learning healthier rhythms.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If sleep deprivation becomes severe, involve medical or mental health professionals.',
            "age_group": 'Ages 14-18',
            "category": 'Bedtime',
            "sort_order": 24,
            "active": 1,
        },
        {
            "title": 'When It Happens in Public',
            "content": 'Observable Behavior: Meltdowns, yelling, crying, or unsafe behavior in stores, church, school events, or public spaces.Trauma-Informed Explanation:Public spaces increase sensory load and reduce felt safety. The nervous system overwhelms quickly.Caregiver Response:Prioritize regulation over appearances.\nIgnore the audience. Your child needs you to be with them right now, not managing how it looks. Focus on your child, not the stares. Your calm, present connection is what matters.Step-by-Step Actions:\nRemove from stimulation if possible.\nLower your voice and body posture.\nFocus on safety, not compliance.\nLeave if needed without shame.What NOT To Do:• Do not escalate to "prove a point"• Do not threaten punishment• Do not worry about judgmentRepair Guidance:Later, talk about what made public spaces hard and plan supports for next time.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If public behavior becomes unsafe, leave the environment immediately.',
            "age_group": 'Ages 4-6',
            "category": 'Public Dysregulation',
            "sort_order": 25,
            "active": 1,
        },
        {
            "title": 'When It Happens in Public',
            "content": 'Observable Behavior: Meltdowns, yelling, crying, or unsafe behavior in stores, church, school events, or public spaces.Trauma-Informed Explanation:Public spaces increase sensory load and reduce felt safety. The nervous system overwhelms quickly.Caregiver Response:Prioritize regulation over appearances.\nIgnore the audience. Your child needs you to be with them right now, not managing how it looks. Focus on your child, not the stares. Your calm, present connection is what matters.Step-by-Step Actions:\nRemove from stimulation if possible.\nLower your voice and body posture.\nFocus on safety, not compliance.\nLeave if needed without shame.What NOT To Do:• Do not escalate to "prove a point"• Do not threaten punishment• Do not worry about judgmentRepair Guidance:Later, talk about what made public spaces hard and plan supports for next time.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If public behavior becomes unsafe, leave the environment immediately.',
            "age_group": 'Ages 7-10',
            "category": 'Public Dysregulation',
            "sort_order": 26,
            "active": 1,
        },
        {
            "title": 'When a Teen Melts Down Where Everyone Can See',
            "content": 'Observable Behavior: Yelling, sarcasm, refusal, or emotional shutdown in public settings.Trauma-Informed Explanation:Public dysregulation often masks shame and fear of exposure.Caregiver Response:Preserve dignity first.\nIgnore the audience. Your child needs you to be with them right now, not managing how it looks. Focus on your child, not the stares. Your calm, present connection is what matters.Step-by-Step Actions:\nReduce audience quickly.\nSpeak quietly and respectfully.\nAvoid discipline in public.\nAddress expectations later.What NOT To Do:• Do not argue publicly• Do not shame• Do not threaten consequencesRepair Guidance:Later, discuss coping strategies and natural consequences with respect and belief in growth.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If behavior escalates to danger, follow safety protocols.',
            "age_group": 'Ages 11-13',
            "category": 'Public Dysregulation',
            "sort_order": 27,
            "active": 1,
        },
        {
            "title": 'When a Teen Melts Down Where Everyone Can See',
            "content": 'Observable Behavior: Yelling, sarcasm, refusal, or emotional shutdown in public settings.Trauma-Informed Explanation:Public dysregulation often masks shame and fear of exposure.Caregiver Response:Preserve dignity first.\nIgnore the audience. Your child needs you to be with them right now, not managing how it looks. Focus on your child, not the stares. Your calm, present connection is what matters.Step-by-Step Actions:\nReduce audience quickly.\nSpeak quietly and respectfully.\nAvoid discipline in public.\nAddress expectations later.What NOT To Do:• Do not argue publicly• Do not shame• Do not threaten consequencesRepair Guidance:Later, discuss coping strategies and natural consequences with respect and belief in growth.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If behavior escalates to danger, follow safety protocols.',
            "age_group": 'Ages 14-18',
            "category": 'Public Dysregulation',
            "sort_order": 28,
            "active": 1,
        },
        {
            "title": 'When They Say Something Scary',
            "content": "Observable Behavior: Statements about self-harm, wanting to disappear, or not wanting to exist.Trauma-Informed Explanation:These statements may reflect distress, not always intent — but must always be taken seriously.Caregiver Response:Stay calm. Do not investigate or assess intent yourself.Step-by-Step Actions:\nPause and regulate yourself.\nAcknowledge distress without minimizing.\nStop app use.\nFollow the child's safety plan or contact professionals.What NOT To Do:• Do not debate seriousness• Do not dismiss or overreact• Do not handle aloneRepair Guidance:Repair happens through professional support, not caregiver problem-solving.Safety Limits:Always escalate to therapist, crisis services, or emergency care as directed.",
            "age_group": 'Ages 7-10',
            "category": 'Threat Statements',
            "sort_order": 29,
            "active": 1,
        },
        {
            "title": 'When They Say Something Scary',
            "content": "Observable Behavior: Statements about self-harm, wanting to disappear, or not wanting to exist.Trauma-Informed Explanation:These statements may reflect distress, not always intent — but must always be taken seriously.Caregiver Response:Stay calm. Do not investigate or assess intent yourself.Step-by-Step Actions:\nPause and regulate yourself.\nAcknowledge distress without minimizing.\nStop app use.\nFollow the child's safety plan or contact professionals.What NOT To Do:• Do not debate seriousness• Do not dismiss or overreact• Do not handle aloneRepair Guidance:Repair happens through professional support, not caregiver problem-solving.Safety Limits:Always escalate to therapist, crisis services, or emergency care as directed.",
            "age_group": 'Ages 11-13',
            "category": 'Threat Statements',
            "sort_order": 30,
            "active": 1,
        },
        {
            "title": 'When They Say Something Scary',
            "content": "Observable Behavior: Statements about self-harm, wanting to disappear, or not wanting to exist.Trauma-Informed Explanation:These statements may reflect distress, not always intent — but must always be taken seriously.Caregiver Response:Stay calm. Do not investigate or assess intent yourself.Step-by-Step Actions:\nPause and regulate yourself.\nAcknowledge distress without minimizing.\nStop app use.\nFollow the child's safety plan or contact professionals.What NOT To Do:• Do not debate seriousness• Do not dismiss or overreact• Do not handle aloneRepair Guidance:Repair happens through professional support, not caregiver problem-solving.Safety Limits:Always escalate to therapist, crisis services, or emergency care as directed.",
            "age_group": 'Ages 14-18',
            "category": 'Threat Statements',
            "sort_order": 31,
            "active": 1,
        },
        {
            "title": 'When Switching Activities Causes a Blow-Up',
            "content": 'Observable Behavior: Meltdowns or refusal during transitions (leaving, starting, stopping activities).Trauma-Informed Explanation:Transitions trigger loss of control and unpredictability — common trauma stressors.Caregiver Response:Prepare the nervous system, not just the schedule.\nBefore redirecting, pause and be present with what your child is feeling. Transitions can bring up big emotions, especially for children who have experienced loss. Acknowledge the feeling before moving to the next step.Step-by-Step Actions:\nGive warnings ahead of time.\nUse visual or verbal previews.\nKeep tone calm and consistent.\nAllow extra time.What NOT To Do:• Do not rush abruptly• Do not threaten consequences• Do not interpret resistance as defianceRepair Guidance:Practice transitions during calm times with support and predictability.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If transitions consistently cause severe dysregulation, consult the care team.',
            "age_group": 'Ages 4-6',
            "category": 'Transitions',
            "sort_order": 32,
            "active": 1,
        },
        {
            "title": 'When Switching Activities Causes a Blow-Up',
            "content": 'Observable Behavior: Meltdowns or refusal during transitions (leaving, starting, stopping activities).Trauma-Informed Explanation:Transitions trigger loss of control and unpredictability — common trauma stressors.Caregiver Response:Prepare the nervous system, not just the schedule.\nBefore redirecting, pause and be present with what your child is feeling. Transitions can bring up big emotions, especially for children who have experienced loss. Acknowledge the feeling before moving to the next step.Step-by-Step Actions:\nGive warnings ahead of time.\nUse visual or verbal previews.\nKeep tone calm and consistent.\nAllow extra time.What NOT To Do:• Do not rush abruptly• Do not threaten consequences• Do not interpret resistance as defianceRepair Guidance:Practice transitions during calm times with support and predictability.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If transitions consistently cause severe dysregulation, consult the care team.',
            "age_group": 'Ages 7-10',
            "category": 'Transitions',
            "sort_order": 33,
            "active": 1,
        },
        {
            "title": 'When Everything Becomes a Power Struggle',
            "content": 'Observable Behavior: Refusal, arguing, pushing limits, escalating conflicts over rules.Trauma-Informed Explanation:Control often restores a sense of safety for teens who once had none.\nUnderneath the need for control is often a deeper question: "Am I safe? Do I matter? Can I trust you to lead?"Caregiver Response:Step out of the struggle without giving up structure.Step-by-Step Actions:\nLower emotional intensity.\nState expectations briefly.\nOffer choices where appropriate.\nRevisit consequences later.What NOT To Do:• Do not match intensity• Do not lecture• Do not try to "win"Repair Guidance:Calm-time conversations should focus on responsibility, trust, and belief in the teen\'s ability to grow.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If control battles escalate to threats or violence, involve professionals.',
            "age_group": 'Ages 11-13',
            "category": 'Control Battles',
            "sort_order": 34,
            "active": 1,
        },
        {
            "title": 'When Everything Becomes a Power Struggle',
            "content": 'Observable Behavior: Refusal, arguing, pushing limits, escalating conflicts over rules.Trauma-Informed Explanation:Control often restores a sense of safety for teens who once had none.\nUnderneath the need for control is often a deeper question: "Am I safe? Do I matter? Can I trust you to lead?"Caregiver Response:Step out of the struggle without giving up structure.Step-by-Step Actions:\nLower emotional intensity.\nState expectations briefly.\nOffer choices where appropriate.\nRevisit consequences later.What NOT To Do:• Do not match intensity• Do not lecture• Do not try to "win"Repair Guidance:Calm-time conversations should focus on responsibility, trust, and belief in the teen\'s ability to grow.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:If control battles escalate to threats or violence, involve professionals.',
            "age_group": 'Ages 14-18',
            "category": 'Control Battles',
            "sort_order": 35,
            "active": 1,
        },
        {
            "title": 'When a Young Child Tells You Something Concerning',
            "content": 'Observable Behavior: A young child shares information that suggests abuse, neglect, unsafe touch, or harm, often in simple or fragmented language.Trauma-Informed Explanation:Young children disclose in pieces. Their nervous systems may release information without understanding its meaning. This is not storytelling or imagination—it may be communication shaped by development and safety.Caregiver Response:Your role is not to investigate.Your role is to stay calm, keep the child safe, and follow reporting obligations.Step-by-Step Actions:\nStay calm and keep your tone neutral.\nThank the child for telling you.\nDo not ask follow-up questions beyond clarification needed for safety.\nReassure the child they are not in trouble.\nContact your mandated reporting authority immediately (CPS or local hotline, per your state).\nNotify the child\'s caseworker and therapist according to protocol.What NOT To Do:• Do not ask "why" questions• Do not investigate or interview• Do not promise secrecy• Do not confront alleged individuals• Do not document interpretations—only exact wordsRepair Guidance:After reporting, return to regulation and routine. Let professionals handle next steps. Continue to provide safety, predictability, and calm presence.Safety Limits:If the child is in immediate danger, call emergency services before any other steps.',
            "age_group": 'Ages 4-6',
            "category": 'Safety / Disclosures',
            "sort_order": 36,
            "active": 1,
        },
        {
            "title": 'When a Child Shares Something Serious',
            "content": 'Observable Behavior: The child discloses abuse, unsafe situations, or concerning experiences more clearly but with emotional distress or confusion.Trauma-Informed Explanation:At this age, children may understand that something was wrong but feel conflicted, scared, or worried about consequences. Disclosure may be a mix of relief and fear.Caregiver Response:Believe the child enough to act—without interrogating or escalating emotionally.Step-by-Step Actions:\nStay regulated and listen calmly.\nThank the child for telling you.\nState clearly that your job is to keep them safe.\nDo not ask leading or detailed questions.\nReport immediately to CPS or your mandated reporting agency.\nInform the child\'s caseworker and therapist.What NOT To Do:• Do not promise outcomes• Do not express shock or anger• Do not attempt to verify details• Do not delay reporting to "think about it"Repair Guidance:After reporting, normalize feelings and reassure the child that adults are working to keep them safe. Maintain routines as much as possible.Safety Limits:If disclosure suggests current or imminent danger, call emergency services immediately.',
            "age_group": 'Ages 7-10',
            "category": 'Safety / Disclosures',
            "sort_order": 37,
            "active": 1,
        },
        {
            "title": 'When a Tween Tells You Something That Must Be Reported',
            "content": "Observable Behavior: The child discloses abuse, neglect, sexual contact, or unsafe situations, often with fear, embarrassment, or anger.Trauma-Informed Explanation:Tweens may test disclosure carefully. Shame, loyalty conflicts, and fear of consequences often delay or complicate telling.Caregiver Response:Be steady, honest, and boundaried. This is a moment for clarity, not comfort through secrecy.Step-by-Step Actions:\nStay calm and grounded.\nAcknowledge the courage it took to speak up.\nExplain clearly that you are a mandated reporter and must act to keep them safe.\nDo not probe for details.\nMake the mandated report promptly.\nNotify the care team per protocol.What NOT To Do:• Do not negotiate reporting• Do not ask for proof• Do not minimize or catastrophize• Do not take sides or assign blameRepair Guidance:After reporting, validate emotions without changing boundaries. Reinforce that telling was the right choice, even when it's hard.Safety Limits:If there is risk of immediate harm, emergency services take priority.",
            "age_group": 'Ages 11-13',
            "category": 'Safety / Disclosures',
            "sort_order": 38,
            "active": 1,
        },
        {
            "title": 'When a Teen Discloses Something Serious',
            "content": "Observable Behavior: The teen discloses abuse, exploitation, coercion, or unsafe situations and may ask you not to tell anyone.Trauma-Informed Explanation:Teens often fear loss of control, retaliation, or system involvement. Disclosure can feel like risking everything they have left.Caregiver Response:Be honest. Be firm. Be supportive.Safety outweighs secrecy.Step-by-Step Actions:\nStay regulated and respectful.\nThank the teen for trusting you.\nClearly explain your mandated reporting responsibility.\nDo not agree to keep secrets.\nReport immediately to the appropriate authority.\nNotify the care team according to protocol.What NOT To Do:• Do not promise confidentiality• Do not attempt to handle privately• Do not interrogate• Do not delay due to fear of upsetting the teenRepair Guidance:After reporting, reinforce belief in the teen's ability to survive this process. Emphasize that accountability and protection are not punishments.Safety Limits:If the teen is in immediate danger, emergency services are required.",
            "age_group": 'Ages 14-18',
            "category": 'Safety / Disclosures',
            "sort_order": 39,
            "active": 1,
        },
        {
            "title": 'When Aggression Shows Up',
            "content": 'Observable Behavior: Hitting, kicking, throwing objects, yelling, or aggressive posturing.Trauma-Informed Explanation:This behavior may be happening because:• The child feels overwhelmed and lacks words• A limit triggered a fear response• The nervous system may is in a fight stateCaregiver Response:Interrupt safely and lower intensity.\nBefore you act, remember: your calm presence is the intervention. You do not need to fix this moment. Be near, but respect the child\'s need for space. Let them know you are there without crowding them.Step-by-Step Actions:\nLower your voice and body posture\nState the safety boundary clearly\nBlock unsafe movement if needed\nStay present until calm returnsWhat NOT To Do:Lecture, threaten, escalate consequencesRepair Guidance:Reconnect first. Teach and repair later.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:Escalate if injury risk increases.',
            "age_group": 'Ages 7-10',
            "category": 'Aggression',
            "sort_order": 40,
            "active": 1,
        },
        {
            "title": 'When Anger Turns Physical',
            "content": 'Observable Behavior: Aggressive gestures, threats, physical actions, or destruction.Trauma-Informed Explanation:This behavior may be happening because:• Loss of control feels threatening• Shame or frustration is overwhelming• Fight response is activatedCaregiver Response:Be calm, firm, and safety-focused.\nBefore you act, remember: your calm presence is the intervention. You do not need to fix this moment. Be near, but respect the child\'s need for space. Let them know you are there without crowding them.Step-by-Step Actions:\nIntervene to maintain safety\nUse minimal words\nReduce stimulation\nDefer consequencesWhat NOT To Do:Argue, shame, demand explanationsRepair Guidance:Discuss accountability during calm time.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:Escalate if aggression continues or escalates.',
            "age_group": 'Ages 11-13',
            "category": 'Aggression',
            "sort_order": 41,
            "active": 1,
        },
        {
            "title": 'When a Teen Loses Control',
            "content": 'Observable Behavior: Threatening posture, verbal aggression, property damage, intimidation.Trauma-Informed Explanation:This behavior may be happening because:• Powerlessness feels unsafe• Emotional overload exceeds coping capacity• Fight response has taken overCaregiver Response:Maintain authority without escalation.\nBefore you act, remember: your calm presence is the intervention. You do not need to fix this moment. Be near, but respect the child\'s need for space. Let them know you are there without crowding them.Step-by-Step Actions:\nIntervene for safety\nKeep voice steady\nEnd interaction if needed\nRevisit accountability laterWhat NOT To Do:Engage emotionally, threaten abandonmentRepair Guidance:Reinforce belief in growth and responsibility.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:Seek outside support if safety cannot be maintained.',
            "age_group": 'Ages 14-18',
            "category": 'Aggression',
            "sort_order": 42,
            "active": 1,
        },
        {
            "title": 'When Clingy or Push-Away Behavior Appears',
            "content": 'Observable Behavior: Clinging, crying, rejecting comfort, saying "go away."Trauma-Informed Explanation:This behavior may be happening because:• Fear of separation• Confusion about safety• Testing whether care is reliable\nRemember: What may look like "attention-seeking" behavior is almost always attachment-seeking. The child is asking, "Do I still matter to you?"Caregiver Response:Stay close and predictable.\nBe present without pressure. Your child needs to know you are there, but they may not be ready for closeness yet. Stay available at whatever distance feels safe to them. Your steady presence speaks louder than words.Step-by-Step Actions:\nOffer calm presence\nUse simple reassurance\nMaintain routineWhat NOT To Do:Withdraw, shame, demand independenceRepair Guidance:Consistency builds trust over time.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:None unless behavior escalates.',
            "age_group": 'Ages 4-6',
            "category": 'Attachment Protest',
            "sort_order": 43,
            "active": 1,
        },
        {
            "title": 'When Connection Feels Unstable',
            "content": 'Observable Behavior: Accusations, clinginess, rejection, emotional swings.Trauma-Informed Explanation:This behavior may be happening because:• Fear of loss• Past relational instability• Desire to test safety\nRemember: What may look like "attention-seeking" behavior is almost always attachment-seeking. The child is asking, "Do I still matter to you?"Caregiver Response:Respond to the need, not the words.\nBe present without pressure. Your child needs to know you are there, but they may not be ready for closeness yet. Stay available at whatever distance feels safe to them. Your steady presence speaks louder than words.Step-by-Step Actions:\nStay regulated\nName connection\nHold boundaries gentlyWhat NOT To Do:Defend, argue, withdrawRepair Guidance:Repair after rupture strengthens attachment.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:Escalate if self-harm language appears.',
            "age_group": 'Ages 7-10',
            "category": 'Attachment Protest',
            "sort_order": 44,
            "active": 1,
        },
        {
            "title": 'When a Tween Pushes You Away',
            "content": 'Observable Behavior: Hostile comments, distancing, emotional testing.Trauma-Informed Explanation:This behavior may be happening because:• Fear of closeness• Shame• Uncertainty about belonging\nRemember: What may look like "attention-seeking" behavior is almost always attachment-seeking. The child is asking, "Do I still matter to you?"Caregiver Response:Stay steady and respectful.\nBe present without pressure. Your child needs to know you are there, but they may not be ready for closeness yet. Stay available at whatever distance feels safe to them. Your steady presence speaks louder than words.Step-by-Step Actions:\nAvoid power struggles\nAffirm connection\nMaintain limitsWhat NOT To Do:Chase, withdraw, over-explainRepair Guidance:Address during calm time.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:Monitor for escalation.',
            "age_group": 'Ages 11-13',
            "category": 'Attachment Protest',
            "sort_order": 45,
            "active": 1,
        },
        {
            "title": 'When Everything Becomes "No"',
            "content": 'Observable Behavior: Refusal, defiance, power struggles.Trauma-Informed Explanation:This behavior may be happening because:• Overwhelm• Desire for predictability• Developmental need for autonomy\nUnderneath the need for control is often a deeper question: "Am I safe? Do I matter? Can I trust you to lead?"Caregiver Response:Offer structure with choices.Step-by-Step Actions:\nReduce demands\nOffer two choices\nKeep tone calmWhat NOT To Do:Argue, force complianceRepair Guidance:Practice cooperation during calm moments.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:None unless behavior escalates.',
            "age_group": 'Ages 4-6',
            "category": 'Control Battles',
            "sort_order": 46,
            "active": 1,
        },
        {
            "title": 'When Power Struggles Take Over',
            "content": 'Observable Behavior: Arguing, refusing, escalating demands.Trauma-Informed Explanation:This behavior may be happening because:• Loss of control feels unsafe• Fatigue or stress• Fight response activation\nUnderneath the need for control is often a deeper question: "Am I safe? Do I matter? Can I trust you to lead?"Caregiver Response:Step out of the struggle.Step-by-Step Actions:\nState the limit once\nDisengage from the argument\nOffer a calm reset\nRevisit when regulatedWhat NOT To Do:Engage in back-and-forth arguing, escalate consequences in the momentRepair Guidance:Revisit expectations later.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:Escalate if behavior becomes unsafe.',
            "age_group": 'Ages 7-10',
            "category": 'Control Battles',
            "sort_order": 47,
            "active": 1,
        },
        {
            "title": 'When Little Hands Break Things',
            "content": 'Observable Behavior: Throwing, breaking, tearing items.Trauma-Informed Explanation:This behavior may be happening because:• Big feelings with no outlet• Sensory overload• Frustration\nBehavior that looks like it is "for attention" is often the child\'s way of asking: "Do I still matter? Will you still be here even when I do this?"Caregiver Response:Protect safety and redirect.Step-by-Step Actions:\nRemove dangerous items\nStay calm and present\nOffer a safe alternative for the energy\nCo-regulateWhat NOT To Do:Yell, punish immediately, demand an explanationRepair Guidance:Teach safe release later.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:Escalate if risk of injury to self or others.',
            "age_group": 'Ages 4-6',
            "category": 'Destructive Behavior',
            "sort_order": 48,
            "active": 1,
        },
        {
            "title": 'When Stories Change',
            "content": 'Observable Behavior: Inconsistent stories, denial.Trauma-Informed Explanation:This behavior may be happening because:• Fear of trouble• Imagination mixed with stress• Desire to avoid consequencesCaregiver Response:Focus on safety, not truth-policing.\nBefore addressing the lie, be with your child in whatever fear drove it. The truth will come more easily when they feel safe enough to be honest. Your calm, non-reactive presence creates that safety.Step-by-Step Actions:\nStay calm\nAvoid interrogation\nAcknowledge the feeling behind the story\nRevisit truth gently laterWhat NOT To Do:Demand confession, shame, punish for lying in the momentRepair Guidance:Practice truth-telling in low-stakes moments.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:Escalate if the lie involves safety concerns.',
            "age_group": 'Ages 4-6',
            "category": 'Survival Strategies ("Manipulation")',
            "sort_order": 49,
            "active": 1,
        },
        {
            "title": 'When the Truth Feels Risky',
            "content": 'Observable Behavior: Lying, exaggeration, blame-shifting.Trauma-Informed Explanation:This behavior may be happening because:• Fear of punishment• Shame• Learned survival strategyCaregiver Response:Stay calm and factual.\nBefore addressing the lie, be with your child in whatever fear drove it. The truth will come more easily when they feel safe enough to be honest. Your calm, non-reactive presence creates that safety.Step-by-Step Actions:\nAvoid power struggles over truth\nState what you observed\nOffer safety for honesty\nDiscuss natural consequences laterWhat NOT To Do:Trap, interrogate, shame, or escalateRepair Guidance:Build trust by making honesty safe over time.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:Escalate if the lie involves safety of self or others.',
            "age_group": 'Ages 7-10',
            "category": 'Survival Strategies ("Manipulation")',
            "sort_order": 50,
            "active": 1,
        },
        {
            "title": 'When Separation Feels Too Big',
            "content": 'Observable Behavior: Crying, clinging, refusing to get dressed, hiding, tantrums at drop-off.Trauma-Informed Explanation:This behavior may be happening because:• Separation anxiety• Sensory overwhelm• Transition stressCaregiver Response:Validate the fear and support the transition gently.Step-by-Step Actions:\nAcknowledge the feeling\nKeep the goodbye brief and warm\nUse a transitional object\nCoordinate with the schoolWhat NOT To Do:Sneak away, dismiss the fear, force or dragRepair Guidance:Celebrate brave moments after school. Build a predictable morning routine.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:Seek professional support if refusal persists beyond two weeks.',
            "age_group": 'Ages 4-6',
            "category": 'School Refusal',
            "sort_order": 51,
            "active": 1,
        },
        {
            "title": 'When School Feels Unsafe',
            "content": 'Observable Behavior: Complaints of illness, avoidance, emotional outbursts before school.Trauma-Informed Explanation:This behavior may be happening because:• Fear of failure• Social stress• Loss of controlCaregiver Response:Acknowledge the struggle and hold the expectation gently.Step-by-Step Actions:\nValidate the feeling\nFocus on the next small step\nCollaborate with the school team\nBuild a re-entry planWhat NOT To Do:Dismiss, punish, or allow full avoidance without a planRepair Guidance:Problem-solve together when calm. Celebrate effort, not just attendance.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:Involve professionals if refusal is persistent or worsening.',
            "age_group": 'Ages 7-10',
            "category": 'School Refusal',
            "sort_order": 52,
            "active": 1,
        },
        {
            "title": 'When Avoidance Takes Over',
            "content": 'Observable Behavior: Refusing to get up, skipping classes, emotional shutdown around school topics.Trauma-Informed Explanation:This behavior may be happening because:• Shame• Anxiety• Overwhelm or depressionCaregiver Response:Hold the expectation while addressing the root cause.Step-by-Step Actions:\nAcknowledge the difficulty\nMaintain the expectation\nProblem-solve when regulated\nInvolve the school and mental health teamWhat NOT To Do:Lecture, threaten, or allow indefinite avoidance without supportRepair Guidance:Build a realistic plan with natural outcomes and supports.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:Seek immediate support if depression or self-harm indicators are present.',
            "age_group": 'Ages 14-18',
            "category": 'School Refusal',
            "sort_order": 53,
            "active": 1,
        },
        {
            "title": 'When Curiosity Crosses a Boundary',
            "content": 'Observable Behavior: Touching private areas, showing body parts, imitating adult behavior.Trauma-Informed Explanation:This behavior may be happening because:• Exposure to inappropriate content• Curiosity• Boundary confusionCaregiver Response:Redirect calmly and teach body safety.Step-by-Step Actions:\nInterrupt the behavior calmly\nUse simple, clear language\nTeach private vs. public body rules\nDocument and consult professionals if neededWhat NOT To Do:Shame, overreact, ignore, or interrogateRepair Guidance:Practice body safety rules regularly. Reinforce who safe adults are.Safety Limits:Report to professionals if behavior involves another child or suggests exposure to abuse.',
            "age_group": 'Ages 4-6',
            "category": 'Sexual Behavior',
            "sort_order": 54,
            "active": 1,
        },
        {
            "title": 'When Sexual Behavior Becomes Risky',
            "content": 'Observable Behavior: Risky sexual behavior, boundary violations, sexualized language or actions.Trauma-Informed Explanation:This behavior may be happening because:• Regulation seeking• Trauma reenactment• Dopamine seekingCaregiver Response:Address the boundary without shaming.Step-by-Step Actions:\nInterrupt the behavior\nState the boundary clearly\nDefer deeper conversation to calm time\nInvolve the treatment teamWhat NOT To Do:Shame, ignore, or overreact publiclyRepair Guidance:Discuss boundaries, consent, and natural consequences when calm.Safety Limits:Report immediately if behavior involves coercion, younger children, or abuse indicators.',
            "age_group": 'Ages 14-18',
            "category": 'Sexual Behavior',
            "sort_order": 55,
            "active": 1,
        },
        {
            "title": 'When a Young Child Goes Still',
            "content": 'Observable Behavior: Going silent, freezing, blank stare, hiding, refusing to move.Trauma-Informed Explanation:This behavior may be happening because:• Overwhelm• Fear• Freeze responseCaregiver Response:Offer calm, quiet presence without demands.\nYour job right now is simply to be with your child. You do not need to talk them out of it or rush them through it. Sit nearby at their comfort level. Let your presence say: "I am here. You are not alone in this."Step-by-Step Actions:\nLower your voice and body\nStay nearby without pressure\nOffer a sensory comfort item\nWait for signs of re-engagementWhat NOT To Do:Demand a response, raise your voice, physically move the childRepair Guidance:Create a signal or safe spot plan for next time.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:Seek support if shutdown episodes are prolonged or frequent.',
            "age_group": 'Ages 4-6',
            "category": 'Shutdown / Refusal',
            "sort_order": 56,
            "active": 1,
        },
        {
            "title": 'When a Tween Freezes',
            "content": 'Observable Behavior: Going silent, refusing to respond, emotional flatness, withdrawal.Trauma-Informed Explanation:This behavior may be happening because:• Shame• Fear of failure• Emotional overloadCaregiver Response:Give space without abandoning.\nYour job right now is simply to be with your child. You do not need to talk them out of it or rush them through it. Sit nearby at their comfort level. Let your presence say: "I am here. You are not alone in this."Step-by-Step Actions:\nLet them know you see them\nRemove pressure to talk\nCheck back in later\nOffer a low-demand connection pointWhat NOT To Do:Demand answers, lecture, interpret silence as defianceRepair Guidance:Plan a calm way to ask for a pause when things feel too big.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:Monitor for signs of depression or self-harm.',
            "age_group": 'Ages 11-13',
            "category": 'Shutdown / Refusal',
            "sort_order": 57,
            "active": 1,
        },
        {
            "title": 'When a Young Child Says Scary Things',
            "content": 'Observable Behavior: Saying "I want to die," "I wish I was never born," or threatening to hurt others.Trauma-Informed Explanation:This behavior may be happening because:• Big emotions with limited language• Modeling from others• Distress signalsCaregiver Response:Take it seriously without panicking.Step-by-Step Actions:\nStay calm\nAcknowledge the big feeling\nProvide comfort and safety\nDocument and consult professionalsWhat NOT To Do:Dismiss, punish, or overreact with fearRepair Guidance:Teach that when feelings get that big, we get help from safe adults. We do not keep scary feelings secret.Safety Limits:Always consult a mental health professional when threat statements occur in young children.',
            "age_group": 'Ages 4-6',
            "category": 'Threat Statements',
            "sort_order": 58,
            "active": 1,
        },
        {
            "title": 'When Transitions Trigger Meltdowns',
            "content": 'Observable Behavior: Meltdowns when switching activities, refusal to stop current task, emotional flooding.Trauma-Informed Explanation:This behavior may be happening because:• Loss of control• Executive function strain• AnxietyCaregiver Response:Slow down and support the shift.\nBefore redirecting, pause and be present with what your child is feeling. Transitions can bring up big emotions, especially for children who have experienced loss. Acknowledge the feeling before moving to the next step.Step-by-Step Actions:\nGive advance warnings\nOffer choices within the transition\nAllow extra time\nCo-regulate if neededWhat NOT To Do:Spring changes without warning, rush, or punish the reactionRepair Guidance:Build a transition plan together: warnings, choices, and time so the body can handle the change.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:Escalate if meltdowns become aggressive or unsafe.',
            "age_group": 'Ages 11-13',
            "category": 'Transitions',
            "sort_order": 59,
            "active": 1,
        },
        {
            "title": 'When Change Feels Threatening',
            "content": 'Observable Behavior: Resistance to schedule changes, emotional outbursts, avoidance of new situations.Trauma-Informed Explanation:This behavior may be happening because:• Fear of uncertainty• Identity stress• Emotional overloadCaregiver Response:Acknowledge the difficulty and hold the expectation respectfully.\nBefore redirecting, pause and be present with what your child is feeling. Transitions can bring up big emotions, especially for children who have experienced loss. Acknowledge the feeling before moving to the next step.Step-by-Step Actions:\nName the change clearly\nValidate the feeling\nOffer support and structure\nDiscuss details when calmWhat NOT To Do:Minimize the reaction, force immediate compliance, lectureRepair Guidance:Talk through what the change means and what supports and boundaries are needed.\nWhen your child is ready, offer a try again: "Would you like to practice a different way to handle that? You are learning to be the boss of your body, and every practice counts." After they try again, name the growth: "That took courage. I see you growing."Safety Limits:Seek support if avoidance becomes pervasive or impacts functioning.',
            "age_group": 'Ages 14-18',
            "category": 'Transitions',
            "sort_order": 60,
            "active": 1,
        },
        {
            "title": 'The 30-Second Reset',
            "content": 'When To Use: You feel flooded, reactive, or on the edge of saying something you\'ll regret.What To Do:\nPlant both feet on the ground.\nTake one slow breath in through your nose.\nExhale longer than you inhaled.\nDrop your shoulders.\nSay (silently or out loud): "I don\'t have to solve this right now."',
            "age_group": "Adults",
            "category": "Caregiver Tool",
            "sort_order": 61,
            "active": 1,
        },
        {
            "title": 'Name the State (Not the Story)',
            "content": 'When To Use: Your thoughts are spiraling ("This will never get better," "They\'re doing this on purpose").What To Do:Say internally: "This is a stress response, not the full story."\nThen identify:• Fight• Flight• Freeze',
            "age_group": "Adults",
            "category": "Caregiver Tool",
            "sort_order": 62,
            "active": 1,
        },
        {
            "title": 'Body Before Words',
            "content": 'When To Use: You feel the urge to lecture, explain, or argue.What To Do:• Lower your voice• Slow your movements• Unclench your jaw• Soften your eyes\nSay less. Move slower.',
            "age_group": "Adults",
            "category": "Caregiver Tool",
            "sort_order": 63,
            "active": 1,
        },
        {
            "title": 'The Pause Permission',
            "content": 'When To Use: You feel pressure to respond immediately or "handle it correctly."What To Do:Give yourself explicit permission to pause:\n"I can come back to this. Pausing is responsible, not avoidance."\nThen step away briefly if safety allows.',
            "age_group": "Adults",
            "category": "Caregiver Tool",
            "sort_order": 64,
            "active": 1,
        },
        {
            "title": 'Containment Statement (For Yourself)',
            "content": 'When To Use: The moment feels too big or overwhelming.What To Do:Say internally: "This moment is contained. It will end. I am not trapped in it."',
            "age_group": "Adults",
            "category": "Caregiver Tool",
            "sort_order": 65,
            "active": 1,
        },
        {
            "title": 'Adult Anchor',
            "content": "When To Use: You feel emotionally pulled into the child's chaos.What To Do:Identify one grounding anchor:• A physical object• A steady surface• A phrase\nThen return attention to it for 10 seconds.",
            "age_group": "Adults",
            "category": "Caregiver Tool",
            "sort_order": 66,
            "active": 1,
        },
        {
            "title": 'Expectation Drop (Temporary)',
            "content": 'When To Use: Nothing is working and everyone is escalating.What To Do:Say internally: "We are in regulation mode, not performance mode."\nThen lower demands:• Fewer words• Fewer tasks• Less teaching',
            "age_group": "Adults",
            "category": "Caregiver Tool",
            "sort_order": 67,
            "active": 1,
        },
        {
            "title": 'Check Your Role',
            "content": 'When To Use: You feel responsible for fixing, convincing, or making the child understand.What To Do:Ask yourself: "Is this a safety moment or a teaching moment?"\nIf safety → regulateIf teaching → wait',
            "age_group": "Adults",
            "category": "Caregiver Tool",
            "sort_order": 68,
            "active": 1,
        },
        {
            "title": 'Aftershock Care',
            "content": 'When To Use: After a major incident, once things are quiet.What To Do:• Drink water• Breathe deeply• Sit or move gently• Avoid replaying the incident immediately\nSay: "That was hard. I handled what I could."',
            "age_group": "Adults",
            "category": "Caregiver Tool",
            "sort_order": 69,
            "active": 1,
        },
        {
            "title": 'Repair Without Shame',
            "content": 'When To Use: You snapped, raised your voice, or handled something imperfectly.What To Do:Repair simply: "I got overwhelmed earlier. I\'m working on staying calmer."\nThen move forward.',
            "age_group": "Adults",
            "category": "Caregiver Tool",
            "sort_order": 70,
            "active": 1,
        },
        {
            "title": 'Reality Check (Care System Edition)',
            "content": 'When To Use: You feel like you are failing or doing everything wrong.What To Do:Say internally: "This is hard because it is hard, not because I\'m bad at it."',
            "age_group": "Adults",
            "category": "Caregiver Tool",
            "sort_order": 71,
            "active": 1,
        },
        {
            "title": 'Stop Point',
            "content": 'When To Use: You feel unsafe, dysregulated, or unable to maintain calm authority.What To Do:• Pause app use• Seek another regulated adult• Step away if safe• Follow safety protocols',
            "age_group": "Adults",
            "category": "Caregiver Tool",
            "sort_order": 72,
            "active": 1,
        },
        {
            "title": 'Basic Grounding Script: Here and Now',
            "content": "When To Use: You feel flooded, panicky, or pulled into the child's emotional state.What To Do:Read or say internally (pause for one slow breath after each line):",
            "age_group": "Adults",
            "category": "Caregiver Tool",
            "sort_order": 73,
            "active": 1,
        },
        {
            "title": 'Progressive Muscle Reset: Tension Out, Safety In',
            "content": 'When To Use: Your body feels tight, shaky, or keyed up during or after a crisis.What To Do:Guide yourself through (move slowly, skip any part that feels uncomfortable):',
            "age_group": "Adults",
            "category": "Caregiver Tool",
            "sort_order": 74,
            "active": 1,
        },
        {
            "title": 'Container Exercise: Not Now, But Not Lost',
            "content": 'When To Use: You are holding fear, anger, grief, or overwhelm, but it is not safe or practical to process it yet.What To Do:Read or say internally (visualize closing the container and returning attention to the present moment):',
            "age_group": "Adults",
            "category": "Caregiver Tool",
            "sort_order": 75,
            "active": 1,
        },
        {
            "title": 'Deep Breathing Script: Long Exhale, Steady Body',
            "content": 'When To Use: Your body feels activated, reactive, or tense and you need to slow your nervous system quickly.What To Do:Read or say internally (repeat 3 to 5 cycles, keep the exhale longer than the inhale):',
            "age_group": "Adults",
            "category": "Caregiver Tool",
            "sort_order": 76,
            "active": 1,
        },
    ]

    with get_db() as conn:
        for card in cards:
            conn.execute(
                """INSERT INTO first_aid_cards (title, content, age_group, category, sort_order, active)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (card["title"], card["content"], card["age_group"], card["category"], card["sort_order"], card["active"]),
            )
        conn.commit()


def _reseed_scripts_v2() -> None:
    """One-time migration: replace old scripts with revised v2 content."""
    with get_db() as conn:
        row = conn.execute("SELECT COUNT(*) as cnt FROM scripts WHERE situation LIKE '%Psychoeducational Guidance%'").fetchone()
        if row["cnt"] > 0:
            return
        conn.execute("DELETE FROM scripts")
        conn.commit()
    _seed_scripts()


def _seed_scripts() -> None:
    """Seed Scripts — revised v2 content with full text and disclaimers."""
    if not _table_is_empty("scripts"):
        return

    scripts = [
        {
            "title": 'Regulation First: Young Child Escalated',
            "content": '“You’re safe. I’m here. We don’t have to fix anything yet.”',
            "category": 'Regulation-First',
            "age_group": 'Ages 4-6',
            "situation": 'Psychoeducational Guidance\n\nGoal: Prioritize nervous system regulation before teaching.\nContext: Regulation must come before teaching or consequences. Young children need simple, grounding language.',
            "sort_order": 1,
            "active": 1,
        },
        {
            "title": 'Regulation First: School Age Escalated',
            "content": '“This feels big right now. Let’s slow things down first.”',
            "category": 'Regulation-First',
            "age_group": 'Ages 7-10',
            "situation": 'Psychoeducational Guidance\n\nGoal: Slow down the nervous system before problem-solving.\nContext: Acknowledges the intensity without demanding immediate resolution.',
            "sort_order": 2,
            "active": 1,
        },
        {
            "title": 'Regulation First: Tween Overwhelmed',
            "content": '“I can see you’re overwhelmed. We’ll deal with the rest once things calm.”',
            "category": 'Regulation-First',
            "age_group": 'Ages 11-13',
            "situation": 'Psychoeducational Guidance\n\nGoal: Validate overwhelm and defer problem-solving.\nContext: Validates the experience while deferring problem-solving to a regulated state.',
            "sort_order": 3,
            "active": 1,
        },
        {
            "title": 'Regulation First: Teen Escalated',
            "content": '“I’m going to help keep this safe. We’ll talk it through when we’re both regulated.”',
            "category": 'Regulation-First',
            "age_group": 'Ages 14-18',
            "situation": 'Psychoeducational Guidance\n\nGoal: Emphasize mutual regulation and safety.\nContext: Emphasizes mutual regulation and safety, not immediate compliance or discussion.',
            "sort_order": 4,
            "active": 1,
        },
        {
            "title": 'Aggression: Young Child Hitting/Kicking',
            "content": '“I won’t let you hurt anyone. I’m here to keep everyone safe.”',
            "category": 'Aggression / Fight Response',
            "age_group": 'Ages 4-6',
            "situation": 'Psychoeducational Guidance\n\nGoal: Set a clear safety boundary without shame.\nContext: Clear boundary without shame. Communicates protection for all, including the child.',
            "sort_order": 5,
            "active": 1,
        },
        {
            "title": 'Aggression: School Age',
            "content": 'In the Moment: “Stop. I won’t let you hurt anyone. I’m here to keep everyone safe.”\nCalm Time: “Now that you’re calm, we’re going to talk about what happened and how to make it right.”',
            "category": 'Aggression / Fight Response',
            "age_group": 'Ages 7-10',
            "situation": 'Psychoeducational Guidance\n\nGoal: De-escalation and safety first; teaching and repair later.\nContext: No consequences language during active dysregulation. Repair and accountability come after regulation.',
            "sort_order": 6,
            "active": 1,
        },
        {
            "title": 'Aggression: Tween / Anger Turns Physical',
            "content": 'In the Moment: “I’m stepping in. Safety first. We’ll deal with the rest when you’re regulated.”\nCalm Time: “Choices have outcomes. Let’s talk about what you can do differently next time and how to repair what happened.”',
            "category": 'Aggression / Fight Response',
            "age_group": 'Ages 11-13',
            "situation": 'Psychoeducational Guidance\n\nGoal: Name the boundary, postpone consequences until calm.\nContext: Firm intervention with deferred accountability. Focuses on safety, not punishment.',
            "sort_order": 7,
            "active": 1,
        },
        {
            "title": 'Aggression: Teen Loses Control',
            "content": 'In the Moment: “This is not okay. I’m intervening for safety. We will handle accountability later.”\nCalm Time: “I believe you can make healthier choices. Let’s talk about boundaries, how to repair this, and what trying again looks like. I’m proud of you for being willing to work through this.”',
            "category": 'Aggression / Fight Response',
            "age_group": 'Ages 14-18',
            "situation": 'Psychoeducational Guidance\n\nGoal: Balance authority with respect; defer accountability to a regulated state.\nContext: Authority paired with belief in growth. Accountability is promised, not delivered mid-crisis.',
            "sort_order": 8,
            "active": 1,
        },
        {
            "title": 'Elopement: Young Child Runs',
            "content": '“Your body wants to run because it feels scared. I’m here to help you stay safe.”',
            "category": 'Flight / Avoidance / Elopement',
            "age_group": 'Ages 4-6',
            "situation": 'Psychoeducational Guidance\n\nGoal: Name the flight response; emphasize safety.\nContext: Names the flight response without blame. Emphasizes safety and co-regulation.',
            "sort_order": 9,
            "active": 1,
        },
        {
            "title": 'Elopement: School Age Bolts',
            "content": '“Your body is trying to escape. I’m here to keep you safe.”',
            "category": 'Flight / Avoidance / Elopement',
            "age_group": 'Ages 7-10',
            "situation": 'Psychoeducational Guidance\n\nGoal: Acknowledge the survival response; maintain presence.\nContext: Acknowledges the survival response while maintaining protective presence.',
            "sort_order": 10,
            "active": 1,
        },
        {
            "title": 'Elopement: Tween Threatens to Leave',
            "content": '“I care about you too much to let this be unsafe. I’m right here with you. We’ll talk once things settle.”',
            "category": 'Flight / Avoidance / Elopement',
            "age_group": 'Ages 11-13',
            "situation": 'Psychoeducational Guidance\n\nGoal: Prioritize safety through presence and connection, not force.\nContext: Stays with the child and keeps connection; defers discussion to a regulated time.',
            "sort_order": 11,
            "active": 1,
        },
        {
            "title": 'Elopement: Teen Attempts to Leave',
            "content": '“I’m staying with you, and I’m not going anywhere. I want you safe. If I need to, I’ll get help to keep everyone safe. We’ll talk about the rest when we’re both calm.”',
            "category": 'Flight / Avoidance / Elopement',
            "age_group": 'Ages 14-18',
            "situation": 'Psychoeducational Guidance\n\nGoal: Assert safety as non-negotiable through presence and support.\nContext: Communicates commitment and safety without implying physical restraint. Naming “get help” points to the safety plan, not containment.',
            "sort_order": 12,
            "active": 1,
        },
        {
            "title": 'Shutdown: Young Child',
            "content": 'In the Moment: “You don’t have to talk. I’ll stay close until your body feels safe again.”\nCalm Time: “Next time your body freezes, we can use a signal or a safe spot instead of getting stuck.”',
            "category": 'Freeze / Shutdown',
            "age_group": 'Ages 4-6',
            "situation": 'Psychoeducational Guidance\n\nGoal: Respect the freeze response; offer presence.\nContext: Respects the freeze response and offers presence without demands.',
            "sort_order": 13,
            "active": 1,
        },
        {
            "title": 'Shutdown: School Age',
            "content": '“It looks like your body needs a pause. We can figure things out later.”',
            "category": 'Freeze / Shutdown',
            "age_group": 'Ages 7-10',
            "situation": 'Psychoeducational Guidance\n\nGoal: Name the physiological state; defer problem-solving.\nContext: Names the state without judgment. Defers problem-solving.',
            "sort_order": 14,
            "active": 1,
        },
        {
            "title": 'Shutdown: Tween Freezes',
            "content": 'In the Moment: “You don’t have to answer right now. I’ll check back later.”\nCalm Time: “Freezing happens when things feel too big. Let’s plan a calm way to ask for a pause.”',
            "category": 'Freeze / Shutdown',
            "age_group": 'Ages 11-13',
            "situation": 'Psychoeducational Guidance\n\nGoal: Remove pressure to engage; offer predictable follow-up.\nContext: Removes pressure to engage. Offers a plan for next time.',
            "sort_order": 15,
            "active": 1,
        },
        {
            "title": 'Shutdown: Teen',
            "content": '“I’m here when you’re ready. We’ll talk when it feels manageable.”',
            "category": 'Freeze / Shutdown',
            "age_group": 'Ages 14-18',
            "situation": 'Psychoeducational Guidance\n\nGoal: Respect autonomy; maintain connection.\nContext: Respects autonomy while maintaining connection. No forced engagement.',
            "sort_order": 16,
            "active": 1,
        },
        {
            "title": 'School Refusal: Separation Feels Too Big',
            "content": 'In the Moment: “It’s hard to separate. I’ll help your body feel safe, and we’ll take one step at a time.”\nCalm Time: “Tomorrow we’ll practice the morning routine with a plan that helps your body feel braver.”',
            "category": 'School / Task Avoidance',
            "age_group": 'Ages 4-6',
            "situation": 'Psychoeducational Guidance\n\nGoal: Reduce separation distress; build a plan when calm.\nContext: Co-regulates through separation; problem-solves during calm time.',
            "sort_order": 17,
            "active": 1,
        },
        {
            "title": 'School Refusal: School Feels Unsafe',
            "content": 'In the Moment: “School feels really hard today. Let’s focus on the next small step.”\nCalm Time: “When we’re calm, we’ll talk about what feels unsafe and build a plan with your team.”',
            "category": 'School / Task Avoidance',
            "age_group": 'Ages 7-10',
            "situation": 'Psychoeducational Guidance\n\nGoal: Validate difficulty; break the task into small steps.\nContext: Validates difficulty while breaking the overwhelming task into manageable pieces. Loops in the team.',
            "sort_order": 18,
            "active": 1,
        },
        {
            "title": 'School Refusal: Tween',
            "content": '“I hear that this feels overwhelming. The expectation still stands, and we’ll problem-solve later.”',
            "category": 'School / Task Avoidance',
            "age_group": 'Ages 11-13',
            "situation": 'Psychoeducational Guidance\n\nGoal: Balance empathy with boundary.\nContext: Expectation remains but is paired with future support.',
            "sort_order": 19,
            "active": 1,
        },
        {
            "title": 'School Refusal: Avoidance Takes Over',
            "content": 'In the Moment: “I hear you. The expectation still stands. We’ll problem-solve when you’re regulated.”\nCalm Time: “Avoidance grows anxiety. Let’s make a realistic plan and talk through natural outcomes and supports.”',
            "category": 'School / Task Avoidance',
            "age_group": 'Ages 14-18',
            "situation": 'Psychoeducational Guidance\n\nGoal: Name the avoidance pattern; defer problem-solving.\nContext: Direct but not punitive. Names avoidance while deferring problem-solving.',
            "sort_order": 20,
            "active": 1,
        },
        {
            "title": 'Attachment: Clingy or Push-Away Behavior',
            "content": 'In the Moment: “I’m right here. You’re safe. My care doesn’t go away.”\nCalm Time: “Even when you feel scared, you can come close. We’ll practice safe ways to ask for help.”',
            "category": 'Attachment Protests',
            "age_group": 'Ages 4-6',
            "situation": 'Psychoeducational Guidance\n\nGoal: De-escalate; teach safe ways to seek connection.\nContext: Reassures permanence of care; teaches safe help-seeking during calm time.',
            "sort_order": 21,
            "active": 1,
        },
        {
            "title": 'Attachment: “You don’t love me”',
            "content": 'In the Moment: “I love you even when things are hard. My care doesn’t disappear.”\nCalm Time: “When you’re worried I’ll leave, we can use words instead of pushing. Let’s make a plan for next time.”',
            "category": 'Attachment Protests',
            "age_group": 'Ages 7-10',
            "situation": 'Psychoeducational Guidance\n\nGoal: Counter the attachment fear; emphasize permanence.\nContext: Directly counters the fear. Emphasizes permanence of care and models words over pushing.',
            "sort_order": 22,
            "active": 1,
        },
        {
            "title": 'Attachment: “You don’t care” / Tween Pushes You Away',
            "content": 'In the Moment: “I care even when you’re upset. You can be upset and still be safe with me. I’m not leaving this relationship.”\nCalm Time: “Pushing people away makes sense when trust feels hard. Let’s talk about how to get space without breaking connection.”',
            "category": 'Attachment Protests',
            "age_group": 'Ages 11-13',
            "situation": 'Psychoeducational Guidance\n\nGoal: Affirm care while holding space for conflict.\nContext: Connection and accountability can coexist. Names why pushing away makes sense.',
            "sort_order": 23,
            "active": 1,
        },
        {
            "title": 'Attachment: “You’re just like everyone else”',
            "content": '“I’m not leaving. We can disagree and still have a relationship.”',
            "category": 'Attachment Protests',
            "age_group": 'Ages 14-18',
            "situation": 'Psychoeducational Guidance\n\nGoal: Address abandonment fear; model relational permanence.\nContext: Directly addresses abandonment fear. Models relational permanence despite conflict.',
            "sort_order": 24,
            "active": 1,
        },
        {
            "title": 'Survival Strategies: Stories Change',
            "content": 'In the Moment: “You’re not in trouble right now. Let’s get calm first.”\nCalm Time: “In our family we practice truth. If you’re scared, you can tell me that instead of changing the story.”',
            "category": 'Survival Strategies',
            "age_group": 'Ages 4-6',
            "situation": 'Psychoeducational Guidance\n\nGoal: Avoid a power struggle; prioritize regulation.\nContext: Prioritizes regulation over truth-seeking in the moment. Teaches truth as safe during calm time.',
            "sort_order": 25,
            "active": 1,
        },
        {
            "title": 'Survival Strategies: Truth Feels Risky',
            "content": 'In the Moment: “We’ll talk about what happened later. I’m not going to debate this right now. Right now we’re focusing on calm.”\nCalm Time: “Truth builds trust. Let’s talk about what made the truth feel scary. How can we make this right together? I’m here to help you practice being brave with the truth.”',
            "category": 'Survival Strategies',
            "age_group": 'Ages 7-10',
            "situation": 'Psychoeducational Guidance\n\nGoal: Avoid the power struggle over facts; defer to calm.\nContext: Avoids arguing the lie without escalating. Explores what made truth feel unsafe.',
            "sort_order": 26,
            "active": 1,
        },
        {
            "title": 'Survival Strategies: Lying',
            "content": '“I’m not debating facts right now. We’ll come back to this when calm.”',
            "category": 'Survival Strategies',
            "age_group": 'Ages 11-13',
            "situation": 'Psychoeducational Guidance\n\nGoal: Refuse engagement; defer accountability.\nContext: Refuses engagement in the lie without escalating. Defers accountability.',
            "sort_order": 27,
            "active": 1,
        },
        {
            "title": 'Survival Strategies: Control-Seeking Behavior',
            "content": '“I’m not going to match this energy. We’ll talk about accountability when we’re both calm.”',
            "category": 'Survival Strategies',
            "age_group": 'Ages 14-18',
            "situation": 'Psychoeducational Guidance\n\nGoal: Name the dynamic; maintain authority without escalation.\nContext: Names the dynamic without participating. Maintains authority without escalation.',
            "sort_order": 28,
            "active": 1,
        },
        {
            "title": 'Control Battles: Everything Becomes “No”',
            "content": 'In the Moment: “You can choose: this one or that one. Either way, we’re moving forward.”\nCalm Time: “You’re learning to be in charge of your choices. We’ll practice listening the first time when your body is calm.”',
            "category": 'Control Battles',
            "age_group": 'Ages 4-6',
            "situation": 'Psychoeducational Guidance\n\nGoal: Offer bounded choice; reduce the power struggle.\nContext: Gives autonomy within limits; teaches during calm time.',
            "sort_order": 29,
            "active": 1,
        },
        {
            "title": 'Control Battles: Power Struggles Take Over',
            "content": 'In the Moment: “I’m not arguing. The limit is the limit. We’ll talk when you’re calm.”\nCalm Time: “Now that we’re calm, let’s talk about better ways to handle ‘no.’ What would a try again look like? I’ll help you practice.”',
            "category": 'Control Battles',
            "age_group": 'Ages 7-10',
            "situation": 'Psychoeducational Guidance\n\nGoal: Hold the limit without arguing; teach later.\nContext: Maintains the boundary calmly; practices alternatives during calm time.',
            "sort_order": 30,
            "active": 1,
        },
        {
            "title": 'Destructive Behavior: Little Hands Break Things',
            "content": 'In the Moment: “I won’t let you break things. Let’s move your body in a safe way.”\nCalm Time: “When we calm down, we fix what we can. You can help clean up and make it right.”',
            "category": 'Destructive Behavior',
            "age_group": 'Ages 4-6',
            "situation": 'Psychoeducational Guidance\n\nGoal: Stop the destruction safely; repair when calm.\nContext: Redirects the body safely; builds repair and responsibility during calm time.',
            "sort_order": 31,
            "active": 1,
        },
        {
            "title": 'Sibling Conflict: Young Children',
            "content": '“Everyone needs space right now. We’ll sort this out later.”',
            "category": 'Sibling Conflict',
            "age_group": 'Ages 4-6',
            "situation": 'Psychoeducational Guidance\n\nGoal: Recognize system overload; prioritize separation.\nContext: Prioritizes separation and regulation over resolution.',
            "sort_order": 32,
            "active": 1,
        },
        {
            "title": 'Sibling Conflict: System Overload',
            "content": '“Everyone’s overwhelmed right now. We’re going to pause and reset.”',
            "category": 'Sibling Conflict',
            "age_group": 'Ages 7-10',
            "situation": 'Psychoeducational Guidance\n\nGoal: Name the family-system stress; intervene.\nContext: Names system stress in words a child can understand. Intervenes to prevent escalation.',
            "sort_order": 33,
            "active": 1,
        },
        {
            "title": 'Sibling Conflict: Provoking / Dopamine-Seeking',
            "content": '“I’m going to help us pause right now. Let’s find a different way to get what your brain and your heart need.”',
            "category": 'Sibling Conflict',
            "age_group": 'Ages 11-13',
            "situation": 'Psychoeducational Guidance\n\nGoal: Identify the function of the behavior; redirect.\nContext: Identifies stimulation-seeking and redirects to a healthier source.',
            "sort_order": 34,
            "active": 1,
        },
        {
            "title": 'Sexual Behavior: Curiosity Crosses a Boundary',
            "content": 'In the Moment: “That’s not a safe choice for bodies. I’m going to help you stop. Let’s switch activities.”\nCalm Time: “Bodies have rules. We’ll practice what’s private, what’s safe, and who to tell if you feel confused.”',
            "category": 'Sexual Behavior Boundaries',
            "age_group": 'Ages 4-6',
            "situation": 'Psychoeducational Guidance\n\nGoal: Clear boundary without shame; immediate redirect.\nContext: Firm boundary, immediate redirection, and later teaching about body safety.',
            "sort_order": 35,
            "active": 1,
        },
        {
            "title": 'Sexual Behavior: School Age',
            "content": '“That behavior isn’t allowed. I’ll help you choose something safe.”',
            "category": 'Sexual Behavior Boundaries',
            "age_group": 'Ages 7-10',
            "situation": 'Psychoeducational Guidance\n\nGoal: Firm boundary with supportive redirection.\nContext: Firm boundary with supportive redirection. No investigation or interrogation.',
            "sort_order": 36,
            "active": 1,
        },
        {
            "title": 'Sexual Behavior: Tween',
            "content": '“That crosses a boundary. We’ll talk about expectations later.”',
            "category": 'Sexual Behavior Boundaries',
            "age_group": 'Ages 11-13',
            "situation": 'Psychoeducational Guidance\n\nGoal: Clear limit; defer discussion.\nContext: Clear limit with deferred discussion. Avoids shame while maintaining the boundary.',
            "sort_order": 37,
            "active": 1,
        },
        {
            "title": 'Sexual Behavior: Becomes Risky',
            "content": 'In the Moment: “That crosses a boundary. We’re stopping this now. We’ll talk when calm.”\nCalm Time: “I’m not here to shame you. I am here to keep you safe. We’ll talk about boundaries, consent, and natural consequences.”',
            "category": 'Sexual Behavior Boundaries',
            "age_group": 'Ages 14-18',
            "situation": 'Psychoeducational Guidance\n\nGoal: Direct boundary; defer accountability.\nContext: Direct boundary with deferred accountability. No interrogation in the moment; consent and safety taught during calm time.',
            "sort_order": 38,
            "active": 1,
        },
        {
            "title": 'Public: Meltdown',
            "content": '“We’re going to step away to help your body calm.”',
            "category": 'Public Settings',
            "age_group": 'Ages 4-6',
            "situation": 'Psychoeducational Guidance\n\nGoal: Prioritize regulation over social pressure.\nContext: Removes the child from an overwhelming environment.',
            "sort_order": 39,
            "active": 1,
        },
        {
            "title": 'Public: Conflict',
            "content": '“We’ll handle this privately. Not here.”',
            "category": 'Public Settings',
            "age_group": 'Ages 11-13',
            "situation": 'Psychoeducational Guidance\n\nGoal: Protect dignity; maintain the boundary.\nContext: Protects dignity while maintaining the boundary. Defers discussion to a private setting.',
            "sort_order": 40,
            "active": 1,
        },
        {
            "title": 'Public: Dysregulation',
            "content": '“This conversation will happen later. Right now we’re leaving.”',
            "category": 'Public Settings',
            "age_group": 'Ages 14-18',
            "situation": 'Psychoeducational Guidance\n\nGoal: Clear exit strategy; prioritize safety.\nContext: Clear exit without negotiation. Prioritizes safety and regulation.',
            "sort_order": 41,
            "active": 1,
        },
        {
            "title": 'Threat Statements: Young Child Says Scary Things',
            "content": 'In the Moment: “Those are big feelings. I’m here, and you are safe.”\nCalm Time: “When you feel that upset, we get help from safe adults. We don’t keep scary feelings secret.”',
            "category": 'Threat Statements',
            "age_group": 'Ages 4-6',
            "situation": 'Psychoeducational Guidance\n\nGoal: De-escalate and reassure safety; teach safe help-seeking.\nContext: Co-regulates first; teaches that big or scary feelings get shared with safe adults.',
            "sort_order": 42,
            "active": 1,
        },
        {
            "title": 'Transitions: Meltdowns',
            "content": 'In the Moment: “Switching is hard right now. We’ll slow down and do the next step together.”\nCalm Time: “Transitions strain your brain. Let’s build a plan: warnings, choices, and time so your body can handle the change.”',
            "category": 'Transitions',
            "age_group": 'Ages 11-13',
            "situation": 'Psychoeducational Guidance\n\nGoal: Ease the transition; build a plan when calm.\nContext: Slows the pace in the moment; builds predictable structure during calm time.',
            "sort_order": 43,
            "active": 1,
        },
        {
            "title": 'Transitions: Change Feels Threatening',
            "content": 'In the Moment: “Change is hard. We’ll handle this respectfully, and we’ll talk details when calm.”\nCalm Time: “I believe you can adapt and thrive. Let’s talk through what this change means and what supports and boundaries are needed.”',
            "category": 'Transitions',
            "age_group": 'Ages 14-18',
            "situation": 'Psychoeducational Guidance\n\nGoal: Respect the difficulty of change; plan supports when calm.\nContext: Names the difficulty and affirms capacity; problem-solves supports during calm time.',
            "sort_order": 44,
            "active": 1,
        },
        {
            "title": 'Repair & Try Again: School Age',
            "content": '“Now that we’re calm, let’s talk about what happened. How can we make this right together? I’ll be right here with you while we figure it out. And when you’re ready, we can try again. You are learning, and that takes practice.”',
            "category": 'Repair & Try Again',
            "age_group": 'Ages 7-10',
            "situation": 'Psychoeducational Guidance\n\nGoal: Accountability after regulation; focus on repair.\nContext: Accountability happens only after regulation. Focuses on repair, not punishment.',
            "sort_order": 45,
            "active": 1,
        },
        {
            "title": 'Repair & Try Again: Tween',
            "content": '“Choices have outcomes. Let’s figure out how to make this right together. I believe you can try again and handle it differently. That takes courage, and I see that courage in you.”',
            "category": 'Repair & Try Again',
            "age_group": 'Ages 11-13',
            "situation": 'Psychoeducational Guidance\n\nGoal: Link actions to consequences; involve the child in repair.\nContext: Links actions to consequences in a regulated state. Involves the child in repair.',
            "sort_order": 46,
            "active": 1,
        },
        {
            "title": 'Repair & Try Again: Teen',
            "content": '“You are capable of handling this differently. Let’s talk about what happened, how to repair it, and what a try again looks like. Growth is not about being perfect. It is about being willing to practice.”',
            "category": 'Repair & Try Again',
            "age_group": 'Ages 14-18',
            "situation": 'Psychoeducational Guidance\n\nGoal: Affirm capacity for growth; discuss accountability.\nContext: Affirms capacity for growth. Discusses accountability when both parties are regulated.',
            "sort_order": 47,
            "active": 1,
        },
        {
            "title": 'Caregiver Self-Regulation: Regulation First',
            "content": '“Regulation first. Teaching comes later.”',
            "category": 'Caregiver Self-Regulation',
            "age_group": 'All Ages',
            "situation": 'Psychoeducational Guidance\n\nGoal: Internal reminder for caregivers.\nContext: Reminds you to regulate yourself before intervening. These are internal reminders for you, not things you say to your child.',
            "sort_order": 48,
            "active": 1,
        },
        {
            "title": 'Caregiver Self-Regulation: Behavior Makes Sense',
            "content": '“This behavior makes sense in context. I can stay grounded.”',
            "category": 'Caregiver Self-Regulation',
            "age_group": 'All Ages',
            "situation": 'Psychoeducational Guidance\n\nGoal: Internal reminder for caregivers.\nContext: Reframes behavior through the trauma lens to support your own regulation. These are internal reminders for you, not things you say to your child.',
            "sort_order": 49,
            "active": 1,
        },
        {
            "title": 'Caregiver Self-Regulation: Permission to Repair',
            "content": '“I can pause. I can repair. I don’t have to be perfect.”',
            "category": 'Caregiver Self-Regulation',
            "age_group": 'All Ages',
            "situation": 'Psychoeducational Guidance\n\nGoal: Internal reminder for caregivers.\nContext: Offers self-compassion and permission to make mistakes and repair. These are internal reminders for you, not things you say to your child.',
            "sort_order": 50,
            "active": 1,
        },
    ]


    with get_db() as conn:
        for script in scripts:
            conn.execute(
                """INSERT INTO scripts (title, content, category, age_group, situation, sort_order, active)
                   VALUES (?, ?, ?, ?, ?, ?, ?)""",
                (script["title"], script["content"], script["category"], script["age_group"], script["situation"], script["sort_order"], script["active"]),
            )
        conn.commit()


def _seed_articles() -> None:
    """Seed Learning Library articles from old app."""
    if not _table_is_empty("articles"):
        return

    articles = [
        {
            "title": 'Regulation Before Reason: Why Logic Fails in Crisis',
            "content": 'If you have ever tried to reason with a child in the middle of a meltdown, you already know: logic does not land when the nervous system is on fire.\nOne of the foundational principles of the Healing Home Approach is this: regulation must come before reason.\nWhen a child escalates into fight, flight, or freeze, their brain shifts into survival mode. The amygdala becomes highly active, stress hormones surge, and the prefrontal cortex—the part of the brain responsible for reasoning, empathy, and problem-solving—goes offline.\nThis is not defiance.It is biology.\nIn that moment, asking questions like:\n"Why did you do that?"\n"What were you thinking?"\n"You know better than this."\nwill not produce insight. The thinking brain is not fully available.\nWhat does work?\nFirst, stabilize the nervous system.\nLower your voice.Reduce your words.Increase your predictability.Create physical safety.\nYour goal in crisis is not teaching. It is containment.\nThis does not mean ignoring behavior. It means sequencing correctly.\nStep 1: RegulationStep 2: ReasonStep 3: Repair\nWhen we skip regulation and jump straight to correction, we escalate the stress response further. The child feels attacked or unsafe. Their body pushes harder into fight or flight.\nWhen we regulate first, we communicate safety.\nAnd safety is what reopens the thinking brain.\nRegulation may look like:\nSitting nearby without lecturing\nOffering structured choices\nRemoving the audience\nGuiding breathing\nProviding movement\nFirmly blocking unsafe behavior without emotional intensity\nOnce the nervous system settles, the child can reflect. That is when learning becomes possible.\nThis sequencing protects both attachment and growth. It reduces shame while still allowing accountability.\nOver time, repeated experiences of:\nEscalation → Safe containment → Calm reflection → Repair\nbegin to reshape the brain.\nThis is neuroplasticity in action.\nChildren who have experienced trauma often learned that escalation brought attention, control, or protection. When we consistently respond with calm structure instead of chaos, we teach the nervous system a new pattern.\nRegulation first is not permissive parenting. It is strategic parenting.\nAnd it works.',
            "summary": 'One of the foundational principles of the Healing Home Approach: regulation must come before reason. When a child escalates, the thinking brain goes offline. Learn the correct sequencing of regulation, reason, and repair.',
            "category": 'Regulation & Brain',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 1,
            "active": 1,
        },
        {
            "title": 'What Fight, Flight, Freeze Really Looks Like in Foster and Adopted Children',
            "content": 'Most people understand fight, flight, and freeze in theory. But in foster and adopted children, these survival responses often look like "bad behavior."\nFight may look like:\nHitting\nYelling\nArguing\nThreat statements\nDestroying property\nFlight may look like:\nRunning away (elopement)\nAvoidance\nRefusal\nLeaving the room\nEscaping emotionally\nFreeze may look like:\nShutting down\nBlank stares\nSilent refusal\n"I don\'t know" responses\nDissociation\nThese are not personality flaws. They are protective reflexes.\nChildren who have experienced trauma learned early that the world could be unpredictable or unsafe. Their nervous systems are primed to detect threat—even when there isn\'t one.\nA correction can feel like danger.A transition can feel like loss of control.A raised eyebrow can feel like rejection.\nWhen threat is perceived, the body reacts instantly.\nThis happens faster than logic.\nUnderstanding which survival response is active helps you respond effectively:\nFight → firm, calm boundary + reduced intensityFlight → structure + containment + proximityFreeze → gentle presence + patience + safety\nTrying to correct a freeze response with force often deepens shutdown. Trying to negotiate with a fight response often escalates aggression.\nWhen caregivers shift from "Why are they acting like this?" to "What state is their nervous system in?" the entire approach changes.\nAnd when that shift happens consistently, healing accelerates.',
            "summary": "Most people understand fight, flight, and freeze in theory. But in foster and adopted children, these survival responses often look like 'bad behavior.' Learn to identify which state is active and respond effectively.",
            "category": 'Regulation & Brain',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 2,
            "active": 1,
        },
        {
            "title": 'Why Elopement Is a Nervous System Response, Not Defiance',
            "content": 'Elopement—running away—is one of the most frightening behaviors caregivers face.\nIt is also one of the clearest examples of the "flight" response.\nWhen a child runs, their body believes escape equals safety.\nThis may be triggered by:\nOverwhelm\nFear of consequence\nShame\nLoss of control\nTransitions\nPublic correction\nTrauma reminders\nTo the caregiver, it may look manipulative or attention-seeking.\nTo the nervous system, it feels necessary.\nUnderstanding this does not remove the need for strong safety measures. Elopement requires firm containment and clear boundaries.\nBut it changes the emotional tone.\nInstead of:"How dare you run?"\nWe respond with:"I will keep you safe. Running is not safe."\nSafety first. Emotion second. Teaching later.\nPrevention matters too.\nAsk:\nWhat happens right before running?\nWhat patterns repeat?\nIs it tied to correction, school, visits, embarrassment?\nMany children run when shame spikes. Helping them tolerate correction without panic can reduce elopement significantly.\nAfter the incident, use calm-time repair:\nWhat was your body trying to do?\nWhat would help next time?\nHow can we keep you safe?\nElopement is serious. It must be addressed.\nBut when we respond with regulation and structure rather than anger, we teach the body that safety can exist without escape.',
            "summary": 'Elopement—running away—is one of the most frightening behaviors caregivers face. It is also one of the clearest examples of the flight response. Learn why children run and how to respond with safety and structure.',
            "category": 'Regulation & Brain',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 3,
            "active": 1,
        },
        {
            "title": "The Difference Between Can't and Won't",
            "content": 'One of the most transformative mindset shifts for foster parents is learning to distinguish between "can\'t" and "won\'t."\nWon\'t implies choice.Can\'t implies skill deficit or dysregulation.\nA child in a regulated state who refuses to follow a clear rule may be exercising will.\nA child in fight, flight, or freeze may truly not have access to the skills required in that moment.\nClues it may be "can\'t":\nEscalation is rapid\nEmotional intensity is high\nBehavior is repetitive and reactive\nThe child later expresses remorse\nThe behavior appears triggered\nClues it may be "won\'t":\nCalm defiance\nCalculated testing\nConsistent refusal across environments\nMost trauma-impacted behaviors fall closer to "can\'t" than caregivers initially believe.\nThis does not eliminate accountability. It clarifies sequencing.\nIf it is "can\'t," teach the missing skill.\nIf it is "won\'t," enforce a natural consequence calmly.\nMany children oscillate between the two depending on nervous system state.\nYour job is not to excuse behavior.Your job is to diagnose the moment correctly.\nThat discernment changes everything.',
            "summary": "One of the most transformative mindset shifts for foster parents is learning to distinguish between 'can't' and 'won't.' This distinction changes everything about how you respond to challenging behavior.",
            "category": 'Behavior & Accountability',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 4,
            "active": 1,
        },
        {
            "title": "Why Consequences Don't Work During Dysregulation",
            "content": 'Consequences are important.\nBut timing is everything.\nWhen a child is dysregulated, their brain is not integrating lessons. It is defending against perceived threat.\nApplying consequences during that state often:\nEscalates behavior\nIncreases shame\nReinforces power struggles\nDamages attachment\nThis does not mean ignoring behavior.\nIt means deferring consequences until calm.\nWhen the nervous system settles, the prefrontal cortex re-engages. That is when:\nReflection is possible\nResponsibility can be taken\nNatural consequences make sense\nRepair can occur\nNatural consequences are most effective when they:\nRelate directly to the behavior\nAre proportionate\nAre delivered calmly\nInclude opportunity for repair\nFor example:Breaking something → helping fix or replaceHurting someone → apology and restitutionAvoiding responsibility → completing the task later\nConsequences should teach, not punish.\nWhen paired with regulation and repair, they build internal accountability rather than external fear.\nChildren who experience consistent sequencing:Regulation → Reflection → Natural Consequence → Repair\nbegin to internalize self-control.\nThat is long-term growth.',
            "summary": 'Consequences are important. But timing is everything. When a child is dysregulated, their brain is not integrating lessons. Learn the correct sequencing of regulation, reflection, natural consequence, and repair.',
            "category": 'Behavior & Accountability',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 5,
            "active": 1,
        },
        {
            "title": 'What Attachment Protest Really Means',
            "content": 'Attachment protest is one of the most misunderstood behaviors in foster and adoptive families.\nIt often looks like:\nClinginess followed by rejection\nTesting rules intensely\nSabotaging positive moments\nPushing away after connection\nEscalating when things feel calm\nCaregivers sometimes assume protest means the child is rejecting them.\nIn reality, attachment protest is often about fear.\nChildren who have experienced multiple placements, broken promises, or unpredictable caregiving may struggle to trust stability. When connection deepens, their nervous system can interpret it as risk.\n"If I let myself need you, I could lose you."\nSo they protest.\nThey may pick a fight after a good day. They may escalate after praise. They may create distance when closeness increases.\nThis is not manipulation. It is protection.\nAttachment protest is the nervous system asking:"Are you still safe if I mess this up?"\nYour response matters.\nIf protest is met with withdrawal or emotional retaliation, the child\'s fear is confirmed.\nIf protest is met with calm structure and steady presence, safety builds.\nThis does not mean tolerating unsafe behavior. Boundaries remain firm. But the relational stance stays consistent.\nYou can say:"I won\'t let you hurt me. And I\'m not leaving."\nOver time, repeated experiences of:\nProtest → Containment → Continued connection\nbegin to shift attachment patterns.\nProtest softens when safety feels reliable.',
            "summary": 'Attachment protest is one of the most misunderstood behaviors in foster and adoptive families. It often looks like rejection, but it is really about fear. Learn to recognize and respond to this powerful dynamic.',
            "category": 'Attachment',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 6,
            "active": 1,
        },
        {
            "title": 'Repairing After Conflict: The Most Important Attachment Skill',
            "content": 'Conflict is inevitable.\nRepair is optional.\nIn trauma-impacted homes, repair is one of the most powerful healing tools available.\nMany children from hard places have experienced rupture without repair. Arguments ended with withdrawal. Mistakes ended with rejection. Emotional explosions ended with distance.\nWhen caregivers model healthy repair, they rewrite that narrative.\nRepair does not mean minimizing behavior. It means restoring connection after accountability.\nA healthy repair conversation includes:\nRegulationEveryone is calm.\nReflection"What happened?"\nOwnership"What was your part?"\nRepair action"How can we make this right?"\nReconnection"We\'re still okay."\nRepair builds:\nEmotional literacy\nAccountability\nTrust\nIdentity growth\nWithout repair, conflict hardens into shame.\nWith repair, conflict becomes growth.\nRepair also applies to adults.\nIf you overreact, you can model:"I raised my voice. That wasn\'t helpful. I\'m working on staying calm."\nThat humility teaches far more than perfection ever could.\nIn attachment, it is not the absence of rupture that builds security.\nIt is the presence of consistent repair.',
            "summary": 'Conflict is inevitable. Repair is optional. In trauma-impacted homes, repair is one of the most powerful healing tools available. Learn the five steps of healthy repair and why it matters more than perfection.',
            "category": 'Attachment',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 7,
            "active": 1,
        },
        {
            "title": 'Why Pushing You Away May Be a Test of Safety',
            "content": 'Some children move toward connection when afraid.\nOthers push it away.\nWhen a child says:"I don\'t care.""Leave me alone.""You\'re not my real parent.""I hate you."\nit can feel personal.\nBut pushing away is often a proximity test.\nThe child\'s nervous system may be asking:"If I show you my worst, will you still stay?"\nChildren who experienced abandonment may unconsciously recreate it to feel in control. If they push first, they don\'t have to be surprised later.\nThis dynamic intensifies during:\nTransitions\nDiscipline\nAfter positive bonding moments\nDuring milestones\nYour response must combine:\nBoundary\nStability\nEmotional neutrality\nYou can say:"I hear you. I\'m not leaving."\nYou do not chase. You do not argue. You do not withdraw.\nYou remain steady.\nOver time, when pushing does not create distance, the nervous system begins to soften.\nConsistency—not intensity—builds trust.',
            "summary": "When a child says 'I don't care' or 'I hate you,' it can feel personal. But pushing away is often a proximity test. The child's nervous system is asking: 'If I show you my worst, will you still stay?'",
            "category": 'Attachment',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 8,
            "active": 1,
        },
        {
            "title": 'Building Secure Attachment After Multiple Placements',
            "content": 'Children who have experienced multiple placements often develop protective strategies around attachment.\nThey may:\nAvoid needing adults\nBecome overly self-reliant\nAttach quickly and intensely\nStruggle with trust\nSabotage stability\nEach move reinforces a message:"Connection doesn\'t last."\nBuilding secure attachment after multiple disruptions requires three core elements:\nPredictabilityClear routines. Clear expectations. Follow-through.\nEmotional availabilityCalm responses. Safe repair. Non-reactive boundaries.\nTimeAttachment grows slowly. Especially after rupture.\nChildren may test:\nRules\nPromises\nEmotional reactions\nPermanency language\nTesting is not proof of failure.\nIt is data.\nWhen caregivers respond consistently over time, the nervous system begins to recalibrate.\nSecure attachment does not mean dependency.\nIt means:"I can need you, and I will still be safe."\nFor children with long placement histories, that belief may take years to solidify.\nSteadiness builds it.',
            "summary": 'Children who have experienced multiple placements often develop protective strategies around attachment. Building secure attachment after disruptions requires predictability, emotional availability, and time.',
            "category": 'Attachment',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 9,
            "active": 1,
        },
        {
            "title": "When 'I Hate You' Really Means 'I'm Afraid'",
            "content": 'Few words cut deeper than "I hate you."\nIn trauma-impacted homes, these words are often spoken in moments of vulnerability.\nChildren may say "I hate you" when they:\nFeel corrected\nFeel ashamed\nFear losing connection\nExperience perceived rejection\nAnticipate consequence\nAnger is often easier than fear.\nHatred is often safer than hurt.\nWhen a child says "I hate you," they may be expressing:"I feel exposed.""I feel powerless.""I feel scared."\nYour response shapes meaning.\nReacting with:"How dare you."\nconfirms instability.\nResponding with:"I can see you\'re really upset. I\'m still here."\ncommunicates security.\nThis does not mean ignoring disrespect. Calm-time accountability still matters.\nBut in the moment, prioritize stability.\nOver time, children learn that strong emotions do not dissolve connection.\nAnd that realization builds resilience.',
            "summary": "Few words cut deeper than 'I hate you.' In trauma-impacted homes, these words are often spoken in moments of vulnerability. Learn what is really being expressed and how your response shapes meaning.",
            "category": 'Attachment',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 10,
            "active": 1,
        },
        {
            "title": 'The Skill Behind the Behavior: What Is Missing?',
            "content": 'When behavior escalates, the natural question is:"How do I stop this?"\nA more powerful question is:"What skill is missing?"\nMany trauma-impacted behaviors are not rooted in rebellion. They are rooted in skill deficits.\nA child who hits may lack:\nEmotional regulation skills\nFrustration tolerance\nProblem-solving language\nA child who lies may lack:\nShame tolerance\nSafety around mistakes\nTrust that truth will not equal rejection\nA child who refuses may lack:\nTransition skills\nCognitive flexibility\nDistress tolerance\nBehavior is often an expression of overwhelm meeting an undeveloped skill.\nThis does not remove responsibility. It reframes the intervention.\nIf you focus only on stopping behavior, you may suppress it temporarily.\nIf you teach the missing skill, you change the trajectory.\nSkill-building happens in calm moments.\nIt looks like:\nPracticing asking for space\nRole-playing hard conversations\nTeaching breathing before crisis\nModeling repair after mistakes\nThe Regulation Plan Builder in your home should answer:"When this behavior shows up, what skill are we building?"\nOver time, repeated practice builds new neural pathways.\nAnd when skills strengthen, behavior stabilizes.',
            "summary": "When behavior escalates, a more powerful question than 'How do I stop this?' is 'What skill is missing?' Many trauma-impacted behaviors are rooted in skill deficits, not rebellion.",
            "category": 'Behavior & Accountability',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 11,
            "active": 1,
        },
        {
            "title": 'When Lying Is a Survival Strategy',
            "content": 'Lying can be one of the most triggering behaviors for caregivers.\nIt feels like betrayal.\nBut in trauma-impacted children, lying often began as protection.\nChildren who lived in unpredictable environments may have learned:\nTruth leads to punishment.\nMistakes lead to rejection.\nVulnerability leads to danger.\nIn those environments, lying reduced risk.\nThat pattern can persist long after safety is restored.\nWhen a child lies in your home, ask:"What is the fear underneath?"\nCommon drivers include:\nFear of shame\nFear of consequence\nFear of losing connection\nHabitual self-protection\nResponding with explosive anger confirms the original belief:"Truth is dangerous."\nResponding with calm structure shifts it.\nYou might say:"In this home, we practice truth. Even when it\'s hard. We will handle the behavior, but the truth keeps us connected."\nThen, in calm time:\nDiscuss the behavior.\nApply natural consequences.\nReinforce that honesty is safer long-term.\nLying is not harmless. It requires accountability.\nBut when addressed through both structure and safety, it becomes an opportunity to build integrity rather than fear.',
            "summary": 'Lying can be one of the most triggering behaviors for caregivers. But in trauma-impacted children, lying often began as protection. Learn what fear drives the lying and how to build honesty through safety.',
            "category": 'Behavior & Accountability',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 12,
            "active": 1,
        },
        {
            "title": 'Why Control Battles Escalate So Quickly',
            "content": 'Power struggles are common in foster and adoptive homes.\nThey often escalate rapidly because they tap into a child\'s core fear: loss of control.\nFor children who experienced chaos, neglect, or inconsistent caregiving, control equaled safety.\nWhen a caregiver sets a limit, the nervous system may interpret it as threat.\nThe child may:\nArgue intensely\nRefuse immediately\nEscalate small requests into large conflicts\nPush boundaries repeatedly\nIf the caregiver responds emotionally, the conflict intensifies.\nControl battles feed on escalation.\nThe goal is not to "win."The goal is to stabilize.\nEffective strategies include:\nOffering structured choices ("This one or that one.")\nReducing verbal back-and-forth\nSetting the boundary once, calmly\nAvoiding lectures mid-escalation\nReturning to the topic later in calm time\nNatural consequences still matter.\nBut they should follow regulation, not compete with it.\nWhen caregivers disengage from emotional intensity while maintaining clear limits, control battles lose fuel.\nConsistency, not dominance, wins long-term.',
            "summary": "Power struggles are common in foster and adoptive homes. They often escalate rapidly because they tap into a child's core fear: loss of control. Learn strategies to stabilize without winning.",
            "category": 'Behavior & Accountability',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 13,
            "active": 1,
        },
        {
            "title": 'Teaching Accountability Without Shame',
            "content": 'Accountability and shame are not the same thing.\nShame says:"You are bad."\nAccountability says:"You made a mistake, and you can repair it."\nTrauma-impacted children often carry deep shame already. Layering more shame does not produce growth. It produces hiding, lying, and escalation.\nTeaching accountability requires three steps:\nSeparate identity from behavior."You are not a bad kid. That was not a safe choice."\nApply natural consequences calmly.Repair what was broken. Apologize. Restore what was damaged.\nReinforce growth identity."You are still learning. You can do this differently next time."\nAccountability without shame builds:\nInternal responsibility\nEmotional maturity\nTrust in repair\nWhen children believe mistakes do not erase connection, they are more willing to own them.\nAnd ownership is the foundation of integrity.',
            "summary": "Accountability and shame are not the same thing. Shame says 'You are bad.' Accountability says 'You made a mistake, and you can repair it.' Learn the three steps to building internal responsibility.",
            "category": 'Behavior & Accountability',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 14,
            "active": 1,
        },
        {
            "title": 'Natural Consequences vs. Punishment',
            "content": 'Not all consequences teach.\nPunishment often focuses on discomfort.\nNatural consequences focus on learning.\nPunishment asks:"How do I make this hurt enough to stop?"\nNatural consequences ask:"What outcome logically follows this choice?"\nFor example:\nBreaking something → Helping fix or replace itHurting someone → Apology and repairRefusing homework → Completing it later\nNatural consequences:\nAre connected to the behavior\nAre proportionate\nAre delivered calmly\nInclude opportunity for repair\nPunishment often escalates shame and defiance.\nNatural consequences reinforce cause and effect.\nThe timing matters.\nConsequences applied during dysregulation often fuel escalation.\nConsequences applied during calm time build insight.\nChildren who repeatedly experience:Regulation → Reflection → Natural Consequence → Repair\ndevelop internal accountability.\nThe goal is not control.\nThe goal is growth.',
            "summary": 'Not all consequences teach. Punishment focuses on discomfort. Natural consequences focus on learning. Learn the difference and how to apply consequences that build internal accountability.',
            "category": 'Behavior & Accountability',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 15,
            "active": 1,
        },
        {
            "title": 'Why School Refusal Is Often About Safety',
            "content": 'School refusal can look like defiance.\nIt can also look like:\nStomachaches\nTears\nShutdown\nAggression\nSudden illness before leaving\nFor trauma-impacted children, school can activate threat responses.\nPossible drivers include:\nSeparation anxiety\nFear of embarrassment\nAcademic gaps\nSocial stress\nSensory overload\nFear of failure\nWhen a child refuses school, the nervous system may be signaling:"This environment feels unsafe."\nResponding with:"You\'re going. End of story."\nmay escalate panic.\nResponding with:"I hear that this feels hard. We are still going, and I will help you take the next small step."\nbalances structure and support.\nSchool attendance matters.\nBut how you approach resistance matters more.\nBreak the morning into smaller steps.Reduce lectures.Collaborate in calm time.\nAsk:"What feels hardest about school?"\nOften, the refusal is less about laziness and more about overwhelm.\nWhen caregivers reduce fear and increase predictability, school resistance often softens.',
            "summary": 'School refusal can look like defiance. It can also be stomachaches, tears, shutdown, or aggression. For trauma-impacted children, school can activate threat responses. Learn what drives refusal and how to respond.',
            "category": 'School & System Stress',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 16,
            "active": 1,
        },
        {
            "title": 'After a Visit: Why Behavior Often Escalates',
            "content": 'Visit days can be emotionally complex.\nChildren may return from visits with:\nAggression\nRegression\nWithdrawal\nTears\nDefiance\nRisky behavior\nThis is not necessarily a sign the visit was bad.\nIt is often a sign the nervous system is overloaded.\nVisits can activate:\nLoyalty conflicts\nGrief\nConfusion\nHope\nFear of rejection\nFear of permanency\nChildren may not have the language to process these feelings.\nInstead, the body discharges through behavior.\nCaregivers can prepare by:\nKeeping the post-visit schedule light\nAvoiding major discipline immediately after\nOffering regulation opportunities (movement, quiet space)\nStaying emotionally steady\nYou might say:"Visit days can bring big feelings. I\'m here."\nOver time, creating a predictable post-visit routine helps stabilize the nervous system.\nUnderstanding this pattern reduces personalization and protects attachment.',
            "summary": 'Visit days can be emotionally complex. Children may return with aggression, regression, or withdrawal. This is not necessarily a sign the visit was bad. It is often a sign the nervous system is overloaded.',
            "category": 'School & System Stress',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 17,
            "active": 1,
        },
        {
            "title": 'When ADHD and Trauma Overlap',
            "content": 'ADHD and trauma can look similar on the surface:\nImpulsivity\nDistractibility\nEmotional reactivity\nHyperactivity\nPoor executive function\nBut the drivers may differ.\nADHD often involves dopamine regulation challenges.Trauma involves threat detection and stress response.\nSometimes both are present.\nChildren with trauma histories may seek stimulation because:\nCalm feels unfamiliar\nChaos feels predictable\nHigh arousal feels normal\nDopamine-seeking behavior can look like:\nPicking fights\nInstigating siblings\nRisk-taking\nEscalating for stimulation\nUnderstanding this dynamic changes the response.\nInstead of labeling a child "dramatic" or "attention-seeking," caregivers can increase structured stimulation:\nScheduled movement\nSensory breaks\nPredictable physical activity\nClear transitions\nMedication decisions belong to medical providers.But daily structure belongs to the home.\nWhen stimulation is proactive rather than reactive, sibling conflict and impulsive escalation often decrease.',
            "summary": 'ADHD and trauma can look similar on the surface: impulsivity, distractibility, emotional reactivity. But the drivers may differ. Understanding this dynamic changes the response and daily structure.',
            "category": 'School & System Stress',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 18,
            "active": 1,
        },
        {
            "title": "You Cannot Regulate a Child You're Escalated With",
            "content": 'Caregiver regulation is not optional.\nIt is foundational.\nWhen a child escalates, your nervous system reacts too. Heart rate increases. Voice tightens. Thoughts accelerate.\nIf both nervous systems escalate simultaneously, conflict intensifies.\nChildren borrow regulation from adults.\nIf you are calm, their nervous system has something to match.\nIf you are escalated, their threat response intensifies.\nThis does not mean you must be emotionless.\nIt means you must pause before responding.\nStrategies include:\nSlowing your breath\nReducing your words\nLowering your voice\nStepping away briefly if safe\nDelaying consequences until calm\nSometimes the most powerful intervention is silence.\nRegulation is contagious.\nSo is dysregulation.\nYour calm is not weakness.It is leadership.',
            "summary": 'Caregiver regulation is not optional. It is foundational. When a child escalates, your nervous system reacts too. Children borrow regulation from adults. Your calm is not weakness. It is leadership.',
            "category": 'Caregiver Strength',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 19,
            "active": 1,
        },
        {
            "title": 'Recognizing Burnout Before It Turns Into Resentment',
            "content": 'Foster parenting is neurologically demanding.\nConstant vigilance, system navigation, behavioral intensity, and emotional labor accumulate.\nBurnout often appears gradually:\nIncreased irritability\nEmotional numbness\nDreading interactions\nReduced empathy\nFeeling hopeless\nFantasizing about escape\nBurnout is not a failure of love.\nIt is a sign your nervous system is overloaded.\nIgnoring it increases risk of:\nReactive parenting\nAttachment damage\nPlacement disruption\nPreventive steps include:\nScheduled respite\nPeer support\nTherapy for caregivers\nIntentional self-regulation practices\nProtecting marriage time\nReducing non-essential commitments\nYou cannot pour from an empty nervous system.\nProtecting yourself protects the child.\nHealing homes are sustained by regulated adults.\nAnd regulated adults are sustained by intentional care.',
            "summary": 'Foster parenting is neurologically demanding. Burnout often appears gradually: increased irritability, emotional numbness, reduced empathy. Burnout is not a failure of love. It is a sign your nervous system is overloaded.',
            "category": 'Caregiver Strength',
            "age_group": "All Ages",
            "author": "Courtney Elhardt",
            "sort_order": 20,
            "active": 1,
        },
    ]

    with get_db() as conn:
        for article in articles:
            conn.execute(
                """INSERT INTO articles (title, content, summary, category, age_group, author, sort_order, active)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                (article["title"], article["content"], article["summary"], article["category"], article["age_group"], article["author"], article["sort_order"], article["active"]),
            )
        conn.commit()


def _seed_crisis_steps() -> None:
    """Seed crisis de-escalation wizard steps."""
    with get_db() as conn:
        row = conn.execute("SELECT COUNT(*) as cnt FROM page_content WHERE page = 'crisis_steps'").fetchone()
        if row["cnt"] > 0:
            return

    steps = [
        {"title": "Stop & Breathe", "instruction": "Before responding to your child, take one slow breath. Your calm is the first intervention.", "prompt": "You are safe. They are safe. Pause here.", "affirmation": "You are already doing this right by pausing."},
        {"title": "Observe", "instruction": "What do you see? Look at your child's body language, facial expression, and behavior without interpreting yet.", "prompt": "What is their body telling you right now?", "affirmation": "Observation without judgment is powerful."},
        {"title": "Identify the State", "instruction": "Is your child in Fight, Flight, or Freeze? This determines your approach.", "prompt": "Fight = aggression, yelling. Flight = running, avoiding. Freeze = shutdown, silence.", "affirmation": "Naming the state changes the response."},
        {"title": "Reduce Stimulation", "instruction": "Lower your voice. Reduce words. Remove the audience if possible. Create physical safety.", "prompt": "Less input = less threat to their nervous system.", "affirmation": "Simplicity is safety right now."},
        {"title": "Offer Co-Regulation", "instruction": "Your calm presence IS the intervention. Stay nearby. Match their energy with steady, slow responses.", "prompt": "Your body language matters more than your words right now.", "affirmation": "You are their anchor. That is enough."},
        {"title": "Wait for the Window", "instruction": "Do not teach, correct, or discuss until regulation returns. Watch for softening: slower breathing, eye contact, relaxed posture.", "prompt": "Regulation before reason. Always.", "affirmation": "Patience here is not passive. It is strategic."},
        {"title": "Reconnect & Repair", "instruction": "When your child is calm, reconnect gently. Acknowledge what happened without shame. Open the door for repair.", "prompt": "That was hard. We got through it. I'm still here.", "affirmation": "Repair after rupture builds secure attachment."},
    ]

    with get_db() as conn:
        for i, step in enumerate(steps, 1):
            conn.execute(
                """INSERT INTO page_content (page, section, content, content_type, sort_order)
                   VALUES (?, ?, ?, ?, ?)""",
                ("crisis_steps", f"step_{i}_title", step["title"], "text", i * 10),
            )
            conn.execute(
                """INSERT INTO page_content (page, section, content, content_type, sort_order)
                   VALUES (?, ?, ?, ?, ?)""",
                ("crisis_steps", f"step_{i}_instruction", step["instruction"], "textarea", i * 10 + 1),
            )
            conn.execute(
                """INSERT INTO page_content (page, section, content, content_type, sort_order)
                   VALUES (?, ?, ?, ?, ?)""",
                ("crisis_steps", f"step_{i}_prompt", step["prompt"], "text", i * 10 + 2),
            )
            conn.execute(
                """INSERT INTO page_content (page, section, content, content_type, sort_order)
                   VALUES (?, ?, ?, ?, ?)""",
                ("crisis_steps", f"step_{i}_affirmation", step["affirmation"], "text", i * 10 + 3),
            )
        conn.commit()


def _seed_try_again_steps() -> None:
    """Seed Try Again Reset wizard steps."""
    with get_db() as conn:
        row = conn.execute("SELECT COUNT(*) as cnt FROM page_content WHERE page = 'try_again_steps'").fetchone()
        if row["cnt"] > 0:
            return

    steps = [
        {"title": "What Happened?", "instruction": "Talk together about what happened. There is no wrong answer. This is about understanding, not judging.", "prompt": "Ask your child: \"Can you tell me what happened?\" Listen without correcting. Reflect back what you hear: \"It sounds like...\"", "affirmation": "Every story has more than one side. Listening builds trust."},
        {"title": "How Did Your Body Feel?", "instruction": "Help your child connect their emotions to physical sensations. This builds interoception and emotional literacy.", "prompt": "Where did you feel it in your body? Was it hot? Tight? Fast? Shaky?", "affirmation": "Naming body feelings builds the bridge between sensation and regulation."},
        {"title": "What Were You Trying to Do?", "instruction": "Identify the need or goal behind the behavior. All behavior is communication.", "prompt": "Were you trying to feel safe? Get space? Be heard? Have control?", "affirmation": "The need behind the behavior is always valid, even when the behavior is not."},
        {"title": "What Can We Do Differently?", "instruction": "Brainstorm together. Let your child lead when possible. This builds problem-solving and ownership.", "prompt": "Next time your body feels that way, what could you try instead?", "affirmation": "New strategies take practice. There is no failure here, only learning."},
        {"title": "Let's Practice", "instruction": "Role-play the new strategy together. Practice builds muscle memory for regulation.", "prompt": "Let's try it now, together. I'll be right here with you.", "affirmation": "Practice is how the brain learns new pathways. You are building something strong."},
        {"title": "Repair & Reconnect", "instruction": "If someone was hurt or a boundary was crossed, now is the time for repair. Repair is not punishment — it is restoration.", "prompt": "Is there anything you want to say or do to make things feel right again?", "affirmation": "Repair builds integrity. It teaches that mistakes do not break connection."},
        {"title": "Affirmation & Identity", "instruction": "End with a statement about who your child IS — not what they did wrong. Identity shapes behavior over time.", "prompt": "You are someone who can handle hard things. You are learning and growing every day.", "affirmation": "Identity-based affirmation is one of the most powerful tools in long-term behavior change."},
    ]

    with get_db() as conn:
        for i, step in enumerate(steps, 1):
            conn.execute(
                """INSERT INTO page_content (page, section, content, content_type, sort_order)
                   VALUES (?, ?, ?, ?, ?)""",
                ("try_again_steps", f"step_{i}_title", step["title"], "text", i * 10),
            )
            conn.execute(
                """INSERT INTO page_content (page, section, content, content_type, sort_order)
                   VALUES (?, ?, ?, ?, ?)""",
                ("try_again_steps", f"step_{i}_instruction", step["instruction"], "textarea", i * 10 + 1),
            )
            conn.execute(
                """INSERT INTO page_content (page, section, content, content_type, sort_order)
                   VALUES (?, ?, ?, ?, ?)""",
                ("try_again_steps", f"step_{i}_prompt", step["prompt"], "text", i * 10 + 2),
            )
            conn.execute(
                """INSERT INTO page_content (page, section, content, content_type, sort_order)
                   VALUES (?, ?, ?, ?, ?)""",
                ("try_again_steps", f"step_{i}_affirmation", step["affirmation"], "text", i * 10 + 3),
            )
        conn.commit()


def _seed_pages() -> None:
    """Seed static page content (Mandated Reporter, Safety, Caregiver Support, Dashboard)."""
    with get_db() as conn:
        row = conn.execute("SELECT COUNT(*) as cnt FROM page_content WHERE page = 'mandated_reporter'").fetchone()
        if row["cnt"] > 0:
            return

        conn.execute(
            """INSERT INTO page_content (page, section, content, content_type, sort_order)
               VALUES (?, ?, ?, ?, ?)""",
            ('mandated_reporter', "main_content", 'Mandated Reporter Quick Guide\nFor Foster & Kinship Caregivers\nIf the child is in immediate danger\nCall 911\nEmergency services for immediate danger\nFor suspected abuse or neglect:\nYour state\'s Child Abuse Hotline / CPS\n(State-specific links may be provided where available )\nImportant Legal Notice\nThis guide is based primarily on Virginia mandated reporting laws and general best practices. Mandated reporting requirements, definitions of abuse and neglect, reporting timelines, and penalties for failure to report vary significantly by state.\nYou must:\nKnow and follow the mandated reporting laws in your specific stateComplete any state-required mandated reporter trainingConsult with your caseworker, agency, or legal counsel for state-specific guidance\nThis guide does not constitute legal advice. Elhardt Family Wellness LLC is not responsible for actions taken based on this general guidance in jurisdictions where different laws apply.\nFirst: What This Is (And Is Not)\nThis guide is psychoeducational. It is designed to help caregivers respond appropriately and legally when a child shares information that must be reported.\nThis guide does NOT:\nHelp you determine whether abuse "really happened"Teach you how to investigate or question a childReplace professional or legal guidance\nYour role is not to decide.\nYour role is to report and protect.\nWhat Counts as a Reportable Disclosure\nYou must report when a child discloses or you reasonably suspect:\nPhysical abuseSexual abuse or exploitationNeglectUnsafe supervisionExposure to sexual activityCoercive or harmful sexual behaviorOngoing or imminent risk of harm\nYou do NOT need:\nProofCertaintyMultiple disclosures\nReasonable suspicion is enough.\nYour Role in the Moment\nYour job IS to:\nStay calmListen without reactingProtect the childFollow reporting obligations\nYour job is NOT to:\nInvestigateInterviewVerify detailsDecide credibilityPromise secrecyConfront anyone involvedWhat to Say to the Child (Simple & Safe)\n"Thank you for telling me."\n"You didn\'t do anything wrong."\n"My job is to help keep kids safe."\n"I can\'t keep this a secret, but I will stay with you."\nSay only what is needed to maintain safety and trust.\nWhat NOT to Say✗Ask "why"✗Ask leading questions✗Ask for timelines or details✗Express shock, anger, or disbelief✗Make promises about outcomes✗Say you will "handle it yourself"Step-by-Step: What to Do Next1.Pause the conversation once the concern is clear2.Document only the child\'s exact words (no interpretations)3.\nMake the mandated report immediately\n• Child Protective Services (CPS) or state hotline\n\nNotify required parties\n• Caseworker\n• Supervisor (if applicable)\n• Child\'s therapist (per protocol)\n\nReturn to regulation and routine\n• Let professionals handle next steps\nDocumentation Rules (VERY IMPORTANT)•Write only what was said, using quotation marks when possible•Do not include opinions, theories, or conclusions•Do not share notes beyond required reporting channels•Be cautious with written records that could be requested by courts or DSSAfter the Report\nYou may notice:\nIncreased anxietyAnger toward youWithdrawal or clinginessFear of consequences\nThese are normal trauma responses, not signs you did the wrong thing.\nYour role after reporting is to:\nMaintain safetyKeep routines predictableStay emotionally availableAvoid discussing detailsWhen to Seek Immediate Support\nStop using this app and seek professional or emergency support if:\n!The child expresses fear of going home now!The child reports ongoing access to the alleged person!The child shows signs of acute distress or self-harm!You feel unsure how to maintain safetyOne Core Principle to Remember\nProtecting a child is never betrayal.\nReporting is an act of care, not punishment.\nYou do not have to carry this alone.\nThis guide provides general psychoeducational information based on Virginia law and is not legal advice. Always consult with your caseworker, agency, or attorney for guidance specific to your state and situation. © 2026 Elhardt Family Wellness LLC. All rights reserved. The Healing Home Approach™ is a trademark of Elhardt Family Wellness LLC.\nReturn to Dashboard\nInstall The Healing Home Approach\nAdd to your home screen for quick access\nInstall', "textarea", 1),
        )
        conn.execute(
            """INSERT INTO page_content (page, section, content, content_type, sort_order)
               VALUES (?, ?, ?, ?, ?)""",
            ('safety_resources', "main_content", 'Emergency & Safety Resources\nThe Healing Home Approach | Elhardt Family Wellness LLC\nImportant First Note\nThis app provides psychoeducational support only.\nIt does not replace emergency services, crisis intervention, or professional mental health care.\nIf safety is at risk, outside help is required.\nWhen to Get Immediate HelpCall 911\nCall 911 immediately if:\n●A child or teen is in immediate danger●There is:○Active violence○Use or threat of a weapon○Serious injury○A child who has run away and cannot be located●A child or teen has taken steps toward self-harm or suicide●You cannot maintain safety in the home\nWhen in doubt, err on the side of safety.\nSuicide & Crisis Support (United States )Call 988Text 988\nSuicide & Crisis Lifeline\nAvailable 24/7\nUse this if:\n●A child or teen expresses thoughts of wanting to die●There are statements like:○"I don\'t want to be here anymore"○"Everyone would be better off without me"●Emotional distress feels overwhelming●You need immediate guidance but not emergency dispatch\nYou can call for yourself or for a child.\nWhen to Contact the Child\'s Care Team\nContact the child\'s:\nTherapistPsychiatristCaseworkerSupervisor (if applicable)\nIf:\n●Behaviors escalate beyond typical patterns●Safety concerns repeat or worsen●Elopement becomes frequent or risky●Sexual behavior escalates or involves others●Threat statements continue even after support●You feel unsure how to proceed safely\nCare teams exist to help — not to judge.\nMandated Reporting (Abuse or Neglect)\nYou must report to Child Protective Services (CPS) or your state\'s child abuse hotline if you:\n●Receive a disclosure of abuse or neglect●Have reasonable suspicion of abuse or neglect\nYou do not need:\n○Proof○Certainty○Multiple disclosures\nIf a child is in immediate danger, call 911 first, then make the report.\nView Full Mandated Reporter GuideWhen to Pause App Use\nStop using this app and seek outside help if:\n●A situation feels unsafe●You feel too dysregulated to respond calmly●A child is making credible threats of harm●Sexual behavior involves coercion or secrecy●You are unsure whether to report or escalate\nThis app is a support — not a substitute for action.\nA Note About "Doing the Right Thing"\nGetting help does not mean:\n○You failed○You made things worse○You overreacted\nIt means:\n●You took safety seriously●You protected a child●You acted responsiblyOne Core Principle to Remember\nYou are not meant to handle emergencies alone.\nReaching out is part of trauma-informed care.\nCall 911Call 988Text 988Back to Dashboard\nIf someone is in immediate danger, call 911.\nFor crisis support, call or text 988.\nThis app does not replace emergency or professional care.\nInstall The Healing Home Approach\nAdd to your home screen for quick access\nInstall', "textarea", 1),
        )
        conn.execute(
            """INSERT INTO page_content (page, section, content, content_type, sort_order)
               VALUES (?, ?, ?, ?, ?)""",
            ('caregiver_support', "main_content", "Caregiver Support\nYou matter too\nYour Regulation MattersYou cannot pour from an empty cup. Caring for yourself is not selfish; it is essential to caring for your children.\nFoster and kinship caregiving involves chronic stress, secondary trauma, and emotional labor that most people cannot imagine. When you feel overwhelmed, dysregulated, or close to your limit, that is your nervous system telling you it needs support.\nRegulate Me Now!\nQuick, effective tools to help you regulate your nervous system in the moment\nWhen You Need Immediate Support\nCrisis Support:\nCall or text 988\nSuicide & Crisis Lifeline\nEmergency Services:\nCall 911\nIf you or anyone is in immediate danger\nOther resources: Contact your support network, respite care provider, or the child's case worker for help.\nSupport for YouWhen You're About to Lose ItCaregiver Overwhelm\nYou feel flooded, reactive, exhausted, or close to saying or doing something you'll regret.\nWhen You Feel Like You're FailingCaregiver Self-Doubt\nHopelessness, exhaustion, shame, or thoughts of giving up.\nRegulation Videos\nFollow along with these guided videos to help calm your nervous system.\nCaregiver Regulation Follow-AlongA follow-along regulation video for caregiversDiaphragmatic Breathing TechniqueLearn how to practice diaphragmatic breathing with this guided exercise from Cleveland Clinic.Box Breathing for Stress ReliefA simple box breathing technique to help manage stress and anxiety.4-7-8 Breathing TechniqueA guided 4-7-8 breathing exercise that promotes relaxation and calm.Progressive Muscle RelaxationA guided progressive muscle relaxation exercise to release tension throughout the body.Quick 5 Minute Progressive Muscle RelaxationA shorter progressive muscle relaxation session perfect for busy caregivers.5-4-3-2-1 Grounding ExerciseA guided 5-4-3-2-1 sensory grounding exercise to bring you back to the present moment.Grounding Techniques for AnxietyLearn several grounding techniques to manage anxiety and stay present.Guided Imagery for RelaxationA calming guided imagery session from Cincinnati Children's Hospital.Sensory Grounding: Cold Water TechniqueLearn how cold water and temperature change can help regulate the nervous system.Understanding Your Stress ResponseA brief educational video on how stress affects the body and what you can do about it.Remember\nYou are doing hard, important work. Trauma-informed parenting requires emotional labor that most people never see or understand.\nRegulation is contagious. When you pause to care for yourself, you model healthy coping for your children.\nAsking for help is strength, not weakness. No one can do this work alone.\nInstall The Healing Home Approach\nAdd to your home screen for quick access\nInstall", "textarea", 1),
        )
        conn.execute(
            """INSERT INTO page_content (page, section, content, content_type, sort_order)
               VALUES (?, ?, ?, ?, ?)""",
            ('dashboard', "main_content", "The Healing Home Approach\nElhardt Family Wellness\nCourtney Elhardt\ncelhardt@elhardtfamilywellness.com\nWelcome back, Courtney\nWe walk alongside you as you navigate trauma, attachment, and emotional growth with the children in your care.\nFirst Aid for Big BehaviorsImmediate support for challenging moments with age-appropriate guidanceCaregiver SupportWhen you need support, self-care, and regulation toolsMy Family PlanPersonalized profiles and strategies for each childThe Try Again ResetA calm-time tool for practicing repair, building body awareness, and reinforcing identityGrowth TrackerLog and celebrate your child's growth moments with positive reinforcement and weekly reflectionsToolsScripts, kids regulation videos, and printable resourcesLearning LibraryPsychoeducational content on trauma, attachment, and regulationMandated Reporter GuideEssential guidance for responding to disclosures legally and safelySafety & HelpEmergency resources and when to seek professional supportQuick AccessManage your child profiles and personalized strategiesView All Profiles\nRemember: This app complements professional support\nAll guidance should align with your child's treating mental health professional's recommendations. If you're unsure about any strategy, please consult with their therapist before implementing it.\nIf someone is in immediate danger, call 911. For crisis support, call or text 988.\nThis app provides general psychoeducational content only. It does not replace professional mental health treatment, emergency services, or clinical advice.\nThe Healing Home Approach™\n© 2026 Elhardt Family Wellness LLC. All rights reserved.\nWebsite|Contact|Privacy Policy|Terms of Service\nFor adults 18+ only. Intended for caregivers, foster parents, adoptive parents, and professionals working with children.\nInstall The Healing Home Approach\nAdd to your home screen for quick access\nInstall", "textarea", 1),
        )
        conn.commit()

