import {useState, useMemo} from 'react';
import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import HomepageFeatures from '@site/src/components/HomepageFeatures';
import Heading from '@theme/Heading';

import styles from './index.module.css';
import 'remark-notes-plugin/styles.css';

const VALID_TYPES = ['note', 'tip', 'important', 'warning', 'quote', 'bonus'] as const;
type NoteType = typeof VALID_TYPES[number];

// Same aliases the plugin resolves (lib/validation.ts in the repo).
const ALIASES: Record<string, NoteType> = {
  info: 'note',
  hint: 'tip',
  caution: 'warning',
  attention: 'warning',
  danger: 'warning',
  error: 'warning',
  cite: 'quote',
};

// Same geometry as the plugin's icons: an outline (body) and an optional glyph (mark) on a 24 grid.
const ICON_PATHS: Record<NoteType, {body: string; mark: string}> = {
  note: {
    body: 'M7 2.5h7.5l5 5V19a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 19V5A2.5 2.5 0 0 1 7 2.5Z',
    mark: 'M14.5 2.5v3.5a1.5 1.5 0 0 0 1.5 1.5h3.5M8.5 12.5h7M8.5 16.5h4',
  },
  tip: {
    body: 'M9 17v-1.2c0-.8-.3-1.3-.9-1.9A6.2 6.2 0 0 1 6 9.5a6 6 0 0 1 12 0c0 1.9-.8 3.5-2.1 4.4-.6.5-.9 1.1-.9 1.9V17H9Z',
    mark: 'M9.5 20.5h5',
  },
  important: {
    body: 'M6 3.5h12A2.5 2.5 0 0 1 20.5 6v8a2.5 2.5 0 0 1-2.5 2.5h-5.5L8 21v-4.5H6A2.5 2.5 0 0 1 3.5 14V6A2.5 2.5 0 0 1 6 3.5Z',
    mark: 'M12 7.3v3.7M12 13.6h.01',
  },
  warning: {
    body: 'M12 3.5 21.2 19.5H2.8L12 3.5Z',
    mark: 'M12 9.8v3.6M12 16.4h.01',
  },
  quote: {
    body: 'M4 4.5v15',
    mark: 'M9 7.5h11M9 12h11M9 16.5h6',
  },
  bonus: {
    body: 'M12 3c.7 5.3 3.7 8.3 9 9-5.3.7-8.3 3.7-9 9-.7-5.3-3.7-8.3-9-9 5.3-.7 8.3-3.7 9-9Z',
    mark: '',
  },
};

const DEFAULT_MARKDOWN = `> [!note]
> Edit this. Go on.

> [!tip] Pro tip
> Click a button below to add another one, or type a title after the marker.

> [!warning]
> Break the syntax and watch this one vanish — same rule the plugin uses.`;

type ParsedNote = { type: NoteType; title: string; content: string };

function parseNotes(markdown: string): ParsedNote[] {
  const blocks = markdown.split(/\n\s*\n/);
  const notes: ParsedNote[] = [];
  for (const block of blocks) {
    const lines = block.split('\n').filter((l) => l.trim().startsWith('>'));
    if (!lines.length) continue;
    const stripped = lines.map((l) => l.replace(/^>\s?/, ''));
    const match = stripped[0].match(/^\[!(\w+)\](?![-+])/);
    if (!match) continue;
    const marker = match[1].toLowerCase();
    const type = (VALID_TYPES as readonly string[]).includes(marker) ? (marker as NoteType) : Object.prototype.hasOwnProperty.call(ALIASES, marker) ? ALIASES[marker] : undefined;
    if (!type) continue;
    const title = stripped[0].slice(match[0].length).trim();
    const content = stripped.slice(1).filter((l) => l.length > 0).join(' ');
    if (!title && !content) continue;
    notes.push({ type, title: title || type, content });
  }
  return notes;
}

const SAMPLES: Record<NoteType, string> = {
  note: '> [!note]\n> General information goes here.',
  tip: '> [!tip]\n> A helpful suggestion goes here.',
  important: '> [!important]\n> Something the reader must not miss.',
  warning: '> [!warning]\n> Something that can break.',
  quote: '> [!quote]\n> A quotable line goes here.',
  bonus: '> [!bonus]\n> Something extra for the curious.',
};

function Playground() {
  const [markdown, setMarkdown] = useState(DEFAULT_MARKDOWN);
  const notes = useMemo(() => parseNotes(markdown), [markdown]);

  const insert = (type: NoteType) => {
    setMarkdown((prev) => `${prev.replace(/\n+$/, '')}\n\n${SAMPLES[type]}`);
  };

  return (
    <section className={styles.playground}>
      <div className="container">
        <div className={styles.playgroundIntro}>
          <p className={styles.demoLabel}>Try it</p>
          <div className={styles.insertButtonsWrap}>
            <span className={`${styles.tryMeLabel} handwritten`}>poke it →</span>
            <div className={styles.insertButtons}>
              {VALID_TYPES.map((type) => (
                <button key={type} className={styles.insertButton} onClick={() => insert(type)} type="button">
                  + {type}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className={styles.demoGrid}>
          <textarea
            className={styles.demoTextarea}
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            spellCheck={false}
          />
          <div className={styles.demoNotes}>
            {notes.length === 0 && (
              <p className={styles.emptyState}>Nothing valid to render yet — try `{'> [!tip]'}`.</p>
            )}
            {notes.map((note, i) => (
              <aside key={i} className={`remark-note remark-note-${note.type}`} role="note" data-remark-note={note.type}>
                <div className="remark-note-header" data-remark-part="header">
                  <span className="remark-note-icon" data-remark-part="icon">
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                      <path d={ICON_PATHS[note.type].body} />
                      {ICON_PATHS[note.type].mark && <path d={ICON_PATHS[note.type].mark} />}
                    </svg>
                  </span>
                  <span className="remark-note-title" data-remark-part="title">{note.title}</span>
                </div>
                {note.content && (
                  <div className="remark-note-content" data-remark-part="content">
                    <p>{note.content}</p>
                  </div>
                )}
              </aside>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const INSTALL_COMMAND = 'npm install remark-notes-plugin';

function InstallCommand() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(INSTALL_COMMAND);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard API unavailable (e.g. insecure context) — fail silently, the text is still selectable
    }
  };

  return (
    <button type="button" className={styles.installCommand} onClick={copy} aria-label="Copy install command">
      <code>{INSTALL_COMMAND}</code>
      <span className={styles.copyIcon} aria-hidden="true">
        {copied ? '✓' : (
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="9" y="9" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.5"/>
            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" stroke="currentColor" strokeWidth="1.5"/>
          </svg>
        )}
      </span>
    </button>
  );
}

function HomepageHeader() {
  return (
    <header className={styles.hero}>
      <div className="container">
        <Heading as="h1" className={styles.heroTitle}>
          Blockquotes with{' '}
          <span className={styles.heroTitleAccent}>
            something to say.
            <svg className={styles.squiggle} viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true">
              <path d="M2 12C40 4 70 18 110 10C150 2 180 16 220 8C250 2 270 14 298 6" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"/>
            </svg>
          </span>
        </Heading>
        <p className={styles.heroTagline}>
          Six styled note types for your markdown. Write <code>{'[!tip]'}</code>, get a tip. No config, no fuss.
        </p>
        <div className={styles.heroActions}>
          <InstallCommand />
          <Link className={styles.getStarted} to="/docs/intro">
            Get Started
          </Link>
          <Link className={styles.githubLink} href="https://github.com/rishichawda/remark-notes-plugin">
            GitHub
          </Link>
        </div>
      </div>
    </header>
  );
}

export default function Home(): ReactNode {
  const {siteConfig} = useDocusaurusContext();
  return (
    <Layout
      title={siteConfig.title}
      description="Six styled note types for your markdown. Write [!tip], get a tip.">
      <HomepageHeader />
      <Playground />
      <main>
        <HomepageFeatures />
      </main>
    </Layout>
  );
}
