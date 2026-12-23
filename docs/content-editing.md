# Editing the portfolio

Open https://noahkoury.com/#edit or press Ctrl+Alt+E on the homepage. The fragment opens the sign-in form. It grants no permissions. Use a fine-grained GitHub personal access token owned by nkoury, limited to this repository with Contents read/write. Enter it only on the HTTPS portfolio homepage. Never put a token in a URL, a commit, or chat. Exit ends the session. The owner ID is checked against GitHub and GitHub enforces repository permissions on writes.

Select a page in the toolbar. Choose an outlined item, adjust it and press Apply. Use Preview to try ordinary navigation, photo enlargement and 3D buttons. Resume editing to make changes. Page options edits search metadata and profile links. Add photo on a project starts or expands the gallery. Choose a project image to change the caption, alt text, replace it or remove it from display. Removing it does not delete historical files. Use only approved public photos.

Drafts live in memory in this tab. Undo steps back through changes. Publish sends one commit to main and updates cache versions on all public pages. GitHub Pages can take a few minutes to deploy. If main changes while editing, copy your edits before exiting and reopening. If you reload or close the tab, unpublished edits are lost.

Keep the homepage free of third-party scripts in edit mode. The editor requires same-origin frames. If adding proxy headers later, allow frame-ancestors 'self' for public portfolio pages. Never grant external origins permission to frame the editor.
