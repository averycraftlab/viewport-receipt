import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import * as Menu from '@radix-ui/react-dropdown-menu';

// This is a consumer integration of the unmodified published Radix package.
// Controlled negative: a consumer cancels Radix's default close autofocus.
// It is intentionally NOT a report of a defect in Radix.
function App(){
  const [status,setStatus]=useState('No action selected.');
  const variant=document.documentElement.dataset.variant;
  const choose=value=>()=>setStatus('Selected: '+value+'.');
  return <main>
    <header><span className="mark" aria-hidden="true">V</span><p>COMPONENT INTEROPERABILITY</p></header>
    <p className="eyebrow">Radix UI / Dropdown Menu</p>
    <h1>Review export options.</h1>
    <p>A menu can look complete and respond to a mouse while failing to return keyboard focus. Use the same published menu primitive in both variants.</p>
    <section aria-label="Export options">
      <div><h2>Design handoff</h2><p>Inspect the file actions and nested formats.</p></div>
      <Menu.Root>
        <Menu.Trigger id="menu-trigger">File actions <span aria-hidden="true">▾</span></Menu.Trigger>
        <Menu.Portal>
          <Menu.Content id="file-menu" className="dropdown" align="end" sideOffset={7}
            onCloseAutoFocus={variant==='regression'?event=>event.preventDefault():undefined}>
            <Menu.Label className="label">FILE</Menu.Label>
            <Menu.Item id="rename" className="item" onSelect={choose('Rename')}>Rename <span aria-hidden="true">R</span></Menu.Item>
            <Menu.Item id="publish" className="item" disabled>Publish <span aria-hidden="true">Disabled</span></Menu.Item>
            <Menu.Sub>
              <Menu.SubTrigger id="export" className="item">Export <span aria-hidden="true">›</span></Menu.SubTrigger>
              <Menu.Portal>
                <Menu.SubContent id="format-menu" className="dropdown sub" alignOffset={-4} sideOffset={6}>
                  <Menu.Label className="label">FORMAT</Menu.Label>
                  <Menu.Item id="pdf" className="item" onSelect={choose('PDF')}>PDF</Menu.Item>
                  <Menu.Item id="png" className="item" onSelect={choose('PNG')}>PNG</Menu.Item>
                </Menu.SubContent>
              </Menu.Portal>
            </Menu.Sub>
            <Menu.Separator className="separator"/>
            <Menu.Item id="duplicate" className="item" onSelect={choose('Duplicate')}>Duplicate</Menu.Item>
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
      <p id="outcome" role="status">{status}</p>
    </section>
    <footer>Local consumer integration using @radix-ui/react-dropdown-menu 2.3.3. No backend calls or actual file actions.</footer>
  </main>;
}
const root=createRoot(document.getElementById('root'));
flushSync(()=>root.render(<App/>)); // Deterministic fixture bootstrap; no focus manipulation.
