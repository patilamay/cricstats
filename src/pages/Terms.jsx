import { Link } from 'react-router-dom';
import { pageSeo } from '../seo.js';
import { useSeo } from '../useSeo.js';

export default function Terms() {
  useSeo(pageSeo('/terms'));
  return (
    <div className="page prose">
      <h1>Terms of use</h1>
      <p className="muted">Last updated 23 December 2026</p>
      <p>CricStats is a free hobby site about cricket statistics. By using it, you agree to these terms. If you don't agree with them, please don't use the site.</p>

      <h2>Accuracy</h2>
      <ul>
        <li>The stats come from public sources (see <Link to="/about">About</Link>) and are worked out automatically. They can be wrong, incomplete or out of date.</li>
        <li>Answers on the <Link to="/ask">Ask</Link> page are written with AI, which can misread a question or make mistakes. Check anything important against another source.</li>
        <li>The site is for information and fun. Don't rely on it for betting, fantasy contests with money at stake, or any other financial decision.</li>
      </ul>

      <h2>Using the site fairly</h2>
      <ul>
        <li>Don't try to break, overload or get around the limits of the site or the Ask page.</li>
        <li>Don't send automated questions to the Ask page. If you want the data in bulk, <a href="https://github.com/patilamay/cricstats/releases/tag/data">download the database</a> instead.</li>
        <li>Don't use the Ask page for anything unlawful, or type in private information about yourself or anyone else.</li>
        <li>We may limit or block access that harms the site or other people's use of it.</li>
      </ul>

      <h2>Accounts</h2>
      <p>Signing in with Google is optional and saves your Ask conversations. You can delete them, or your whole account, at any time on the <Link to="/privacy">Privacy</Link> page. Saved conversations could be lost if something goes wrong, so keep your own copy of anything you need.</p>

      <h2 id="copyright">Copyright and licences</h2>
      <ul>
        <li>The CricStats name, logo, design and original text are © 2026 CricStats.</li>
        <li>The data, player photos and flags belong to their own sources and are used under open licences. If you reuse them, follow those licences: Cricsheet data needs credit (ODC-BY 1.0), and material from Wikipedia needs credit and must be shared under the same licence (CC BY-SA 4.0). Each photo's author and licence are on the player's page. The full list is under <Link to="/about#credits">credits and licences</Link>.</li>
        <li>You're welcome to link to any page, and to quote stats with a link back.</li>
        <li>If you think something here infringes your copyright, <Link to="/privacy#contact">contact us</Link> with the page address and what the problem is, and we'll look into it and remove it if needed.</li>
      </ul>

      <h2>Not an official site</h2>
      <p>CricStats is independent. It is not connected to or endorsed by the ICC, any cricket board, league, team or player, or by Cricsheet, Wikipedia or ESPNcricinfo. Team, league and competition names are used only to say what the stats are about, and any trademarks belong to their owners.</p>

      <h2>No guarantees</h2>
      <p>The site is provided free and "as is", without warranties of any kind. It may change, go offline or close at any time. As far as the law allows, CricStats and the person who runs it are not liable for any loss that comes from using the site or relying on it. Nothing here removes rights that the law says can't be removed.</p>

      <h2>Other sites</h2>
      <p>The site links to others, such as Wikipedia and ESPNcricinfo. We don't control them and aren't responsible for what's on them.</p>

      <h2>Changes</h2>
      <p>These terms may be updated. The date at the top shows the latest version, and using the site after a change means you accept it.</p>
    </div>
  );
}
