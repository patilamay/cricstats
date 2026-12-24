import { Link } from 'react-router-dom';
import { useMeta } from '../App.jsx';
import { num } from '../format.js';
import { pageSeo } from '../seo.js';
import { useSeo } from '../useSeo.js';

// The short version on top; each question opens when tapped. Credits are always open: the
// licences ask for them to be easy to find.
const Q = ({ q, children }) => <details className="ab-q"><summary>{q}</summary><div>{children}</div></details>;

export default function About() {
  useSeo(pageSeo('/about'));
  const meta = useMeta();
  return (
    <div className="page about-page">
      <header className="stats-band">
        <h1>About CricStats</h1>
        <p>Careers, records, results and scorecards for international cricket and eleven leagues, rebuilt every day.</p>
      </header>

      <div className="ab-list">
        <Q q="Where do the numbers come from?">
          <p>
            Two places. <a href="https://cricsheet.org">Cricsheet</a> publishes ball-by-ball records, which exist for most matches since about 2002: {num(meta.totals.matches)} of them are here.
            {' '}<a href="https://en.wikipedia.org/">Wikipedia</a> fills in the rest: players' career totals, and summaries of older matches back to the first Test in 1877.
          </p>
          <p>We use Cricsheet alone when it covers a player's whole career. Otherwise it's the total on their Wikipedia page, plus every match Cricsheet has recorded since that page was updated.</p>
        </Q>
        <Q q="What is missing?">
          <ul>
            <li>Some international matches are in neither source, so we leave out figures that would need all of them, such as team wins and lowest totals.</li>
            <li>Older matches show the top scorers and bowlers, not the full scorecard, apart from a few famous ones.</li>
            <li>Cricsheet holds back a few hundred matches, including many of Afghanistan's. Those players' careers rely on Wikipedia.</li>
            <li>Wikipedia is written by volunteers and can be out of date or wrong.</li>
          </ul>
        </Q>
        <Q q="How are runs and wickets counted?">
          <ul>
            <li>Balls faced include no-balls but not wides.</li>
            <li>Bowlers are charged runs off the bat, wides and no-balls, but not byes or leg byes.</li>
            <li>Run outs count for the fielder, not the bowler. Retired hurt is not out.</li>
            <li>A four or six that was run, not hit to the boundary, doesn't count as a boundary.</li>
            <li>Super Overs are on the scorecard but not in career figures.</li>
          </ul>
          <p>The <Link to="/glossary">glossary</Link> explains each column.</p>
        </Q>
        <Q q="How does Ask work?">
          <p>
            You type a question in plain English on the <Link to="/ask">Ask</Link> page. An AI model (Claude, by Anthropic) turns it into a database query, which runs in your browser on this site's data.
            The model sees your question, your earlier questions in the same conversation and the first rows of each result. It can misread a question, so each answer says how it was counted.
          </p>
        </Q>
      </div>

      <section className="ab-credits" id="credits" aria-labelledby="credits-title">
        <h2 id="credits-title">Credits and licences</h2>
        <ul>
          <li><b>Ball-by-ball data</b> <span><a href="https://cricsheet.org">Cricsheet</a>, <a href="https://opendatacommons.org/licenses/by/1-0/">Open Data Commons Attribution License 1.0</a></span></li>
          <li><b>Career totals and older matches</b> <span><a href="https://en.wikipedia.org/">Wikipedia</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></span></li>
          <li><b>Player photos</b> <span><a href="https://commons.wikimedia.org/">Wikimedia Commons</a>; each photo's author and licence are on the player's page</span></li>
          <li><b>Flags</b> <span><a href="https://github.com/lipis/flag-icons">flag-icons</a>, MIT License</span></li>
          <li><b>Our database</b> <span><a href="https://github.com/patilamay/cricstats/releases/tag/data">Download it from GitHub</a>, under the same terms as its sources</span></li>
        </ul>
      </section>
    </div>
  );
}
