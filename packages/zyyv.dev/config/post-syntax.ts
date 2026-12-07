const syntaxScopes = {
  punctuation: ['punctuation', 'meta.brace'],
  comment: ['comment', 'punctuation.definition.comment'],
  keyword: ['keyword', 'storage', 'variable.language'],
  callable: ['entity.name.function', 'support.function'],
  string: ['string'],
  constant: ['constant.language', 'variable.other.constant', 'support.constant'],
  type: ['entity.name.type', 'entity.name.class', 'support.type', 'support.class'],
  number: ['constant.numeric'],
  property: ['entity.other.attribute-name', 'support.type.property-name'],
} as const

function postSyntaxTheme(
  type: 'light' | 'dark',
  fg: string,
  bg: string,
  colors: Record<keyof typeof syntaxScopes, string>,
) {
  const roles = Object.keys(syntaxScopes) as (keyof typeof syntaxScopes)[]
  return {
    name: `post-${type}`,
    type,
    fg,
    bg,
    settings: roles.map((role) => ({
      scope: [...syntaxScopes[role]],
      settings: { foreground: colors[role] },
    })),
  }
}

// Cosmofi Daybreak and Starfield syntax roles, with stronger punctuation contrast.
export const postSyntaxThemes = {
  default: postSyntaxTheme('light', '#535248', '#f6f0e6', {
    punctuation: '#6e6d68',
    comment: '#6e6d68',
    keyword: '#9a5255',
    callable: '#696685',
    string: '#6a7038',
    constant: '#387562',
    type: '#8d6135',
    number: '#8d6135',
    property: '#696685',
  }),
  dark: postSyntaxTheme('dark', '#c1bfb3', '#1d2027', {
    punctuation: '#8a8981',
    comment: '#92918b',
    keyword: '#dc8789',
    callable: '#a19ec2',
    string: '#a0a77b',
    constant: '#539579',
    type: '#bd9976',
    number: '#bd9976',
    property: '#a19ec2',
  }),
}
