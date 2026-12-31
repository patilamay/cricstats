import { Link } from 'react-router-dom';
import { useMeta } from '../App.jsx';
import { date, num } from '../format.js';
import { pageSeo } from '../seo.js';
import { useSeo } from '../useSeo.js';

export default function About() {
  useSeo(pageSeo('/about'));
  const meta = useMeta();
  return (
    <div className="page prose">
      <h1>About CricStats</h1>
      <p>
        CricStats turns ball-by-ball records of {num(meta.totals.matches)} matches into career statistics, leaderboards,
        records and scorecards for international cricket and the major franchise leagues. The numbers are rebuilt from scratch every day,
        so new matches appear shortly after <a href="https://cricsheet.org">Cricsheet</a> publishes them.
      </p>

      <h2>Where the data comes from</h2>
      <p>
        Ball-by-ball data comes from Cricsheet, which publishes it free under the Open Data Commons Attribution License.
        Older matches and career totals come from Wikipedia, as explained below.
        The latest match currently included was played on {date(meta.latestMatch)}.
      </p>

      <h2>Asking questions</h2>
      <p>
        On the <Link to="/ask">Ask</Link> page you can type a question in plain English. An AI model (Claude, by Anthropic) turns it into a database query,
        which then runs in your browser against the same data as the rest of the site. The model sees your question and the first rows of the result, nothing else about you.
        Each answer says how it was counted, because the model can misread a question.
      </p>

      <h2>Complete careers: Cricsheet plus Wikipedia</h2>
      <p>
        Ball-by-ball records only exist for international matches from about 2001 onward. For full careers in Tests, ODIs and T20Is,
        the site combines two sources: each player's career totals from their{' '}
        <a href="https://en.wikipedia.org/">Wikipedia</a> page, as of the date the page gives, plus every match Cricsheet has recorded
        since that date. When Cricsheet covers a player's whole career, its figures are used on their own.
        These combined figures appear under "Whole careers" in the Batting, Bowling and Fielding tables, the home page leaders and the International career table on player pages.
      </p>
      <p>
        This also covers matches Cricsheet doesn't publish. Cricsheet withholds a few hundred matches, including many of Afghanistan's
        internationals, so for those players the Wikipedia totals carry most of the career.
      </p>
      <p>
        Wikipedia figures are maintained by volunteers and can occasionally be out of date or wrong. Wikipedia content is available under{' '}
        <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.
        {meta.wiki && ` Career totals currently come from ${num(meta.wiki.players)} Wikipedia articles.`}
      </p>

      <h2>Matches before ball-by-ball records</h2>
      <p>
        For international matches without ball-by-ball data, mostly before 2002, the site uses the match summaries on Wikipedia's
        series and tournament articles. They give the innings totals, the top scorers and bowlers of each innings, the result,
        venue, umpires and toss, back to the first Test in 1877. A small number of famous matches have a full scorecard on
        Wikipedia, and those are shown in full. These matches appear in results and the all-time records lists. Some older matches are still missing, so for
        internationals we don't show team win counts or lowest totals.
        {meta.history && ` Currently ${num(Object.values(meta.history).reduce((a, h) => a + h.added, 0))} such matches are included.`}
      </p>

      <h2>What is and isn't covered</h2>
      <p>
        Career tables for international cricket cover whole careers, in every era. Season tables, team tables, lowest totals and most-sixes records need full
        player data for every match, so they are shown only where we have it: for leagues, except a few early seasons with
        matches missing. International ones will appear once their older scorecards are complete. The list below counts the
        matches with ball-by-ball data.
      </p>
      <ul>
        {meta.competitions.map((c) => (
          <li key={c.id}><Link to={`/stats/${c.id}`}>{c.name}</Link>: {num(c.matches)} matches, {date(c.from)} to {date(c.to)}</li>
        ))}
      </ul>

      <h2>How the numbers are counted</h2>
      <ul>
        <li>Balls faced include no-balls but not wides.</li>
        <li>Bowlers are charged runs off the bat, wides and no-balls, but not byes or leg-byes.</li>
        <li>Bowlers are credited with bowled, caught, lbw, stumped and hit-wicket dismissals. Run outs count for the fielder.</li>
        <li>Retired hurt is not a dismissal. A four or six that was run rather than hit to the boundary does not count as a boundary.</li>
        <li>Super Overs appear on scorecards but are left out of career figures.</li>
        <li>Players are matched across competitions with Cricsheet's player register, so a player's IPL and international careers sit on one page.</li>
      </ul>
      <p>See the <Link to="/glossary">glossary</Link> for what each column means.</p>

      <h2 id="credits">Credits and licences</h2>
      <ul>
        <li>Ball-by-ball data from <a href="https://cricsheet.org">Cricsheet</a>, made available under the{' '}
          <a href="https://opendatacommons.org/licenses/by/1-0/">Open Data Commons Attribution License 1.0</a>.</li>
        <li>Career totals and older match summaries from <a href="https://en.wikipedia.org/">Wikipedia</a>, under{' '}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</li>
        <li>Player photos from <a href="https://commons.wikimedia.org/">Wikimedia Commons</a>; each photo's author and licence are shown on the player's page.</li>
        <li>Flags from <a href="https://github.com/lipis/flag-icons">flag-icons</a> (MIT License).</li>
        <li>The downloadable database is published on <a href="https://github.com/patilamay/cricstats/releases/tag/data">GitHub</a> under the same terms as its sources.</li>
      </ul>
    </div>
  );
}
