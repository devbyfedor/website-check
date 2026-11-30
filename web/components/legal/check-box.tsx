import type { CheckBoxTexts } from '../../lib/info-texts';
import s from '../bfsg/bfsg.module.css';

// Session C6: the box that leads to the check, under the text of "So prüfen wir", "Für Agenturen" and the 404 page. Not
// designed: the box "Wie barrierefrei ist Ihre Seite?" of bfsg.html (its frame, heading, text and the filled button
// "Website prüfen"), as wide as it is there at 1440 px (two boxes of 548 px), the full width of the text on a phone.
export function CheckBox({ texts }: { texts: CheckBoxTexts }) {
  return (
    <div className={`${s.check} max-w-[548px]`}>
      <h2 className="m-0 font-head text-[26px] font-semibold">{texts.heading}</h2>
      <p className="m-0 text-[16px] leading-[1.5] text-chalk-muted">{texts.text}</p>
      <a className={s.btnb} href="/">
        {texts.link}
      </a>
    </div>
  );
}
