const APP_TITLE = "What's for Dinner?"

export function Header() {
  return (
    <header className="header">
      <div className="container header__inner">
        <span className="header__icon" role="img" aria-label="Chef hat">
          👨‍🍳
        </span>
        <h1 className="header__title">{APP_TITLE}</h1>
      </div>
    </header>
  )
}
