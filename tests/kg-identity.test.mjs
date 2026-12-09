import test from 'node:test'
import assert from 'node:assert/strict'
import { withoutKgIdentity, hasKgEntries, removalWarning, describeUnlinked } from '../src/components/kgIdentity.js'

const K = (n) => `https://kg.ebrains.eu/api/instances/${n}`
const loadedGroup = {
  id: 1, kgId: K('g'), loadedStates: [{ kgId: K('gs'), lookupLabel: 'G state' }], name: 'G',
  groupState: { kgId: K('gs'), lookupLabel: 'G state', ageMin: '3' },
  subjects: [{ id: 2, kgId: K('s'), loadedStates: [{ kgId: K('st'), lookupLabel: 's_state1' }], subjectID: 's',
    states: [{ id: 3, kgId: K('st'), lookupLabel: 's_state1', age: '5' }] }],
}

test('a copy loses the KG identity of the entry, its state, its members and their states, and keeps the rest', () => {
  const copy = withoutKgIdentity(loadedGroup)
  assert.equal(hasKgEntries(copy), false)
  assert.equal(JSON.stringify(copy).includes('kgId'), false)
  assert.equal(JSON.stringify(copy).includes('loadedStates'), false)
  assert.equal(copy.groupState.ageMin, '3')
  assert.equal(copy.subjects[0].subjectID, 's')
  assert.equal(copy.subjects[0].states[0].age, '5')
  assert.equal(loadedGroup.subjects[0].kgId, K('s'))          // the original is not changed
})

test('an entry counts as loaded when it, a state or a member has a kgId', () => {
  assert.equal(hasKgEntries(loadedGroup), true)
  assert.equal(hasKgEntries({ id: 1, subjects: [{ states: [{ kgId: K('x') }] }] }), true)
  assert.equal(hasKgEntries({ id: 1, collectionState: { kgId: K('x') }, samples: [] }), true)
  assert.equal(hasKgEntries({ id: 1, subjectID: 'new', states: [{ id: 2 }] }), false)
  assert.equal(hasKgEntries(undefined), false)
})

test('the removal warning says the entry stays in the KG and the curator deletes it there', () => {
  const state = removalWarning('time point', 'subject')
  assert.equal(state.title, 'Remove this time point of the subject?')
  assert.match(state.content, /unlinked from the subject/)
  assert.match(state.content, /stays in the Knowledge Graph/)
  assert.match(state.content, /curator/)
  assert.match(removalWarning('subject').content, /no longer linked to this dataset/)
  assert.match(removalWarning('group').content, /^This group \(or subjects in it\) was loaded/)
})

test('the unlinked entries of the upload become one line each', () => {
  assert.deepEqual(describeUnlinked([
    { type: 'SubjectState', id: K('a'), label: 's_state1', unlinkedFrom: "subject 's'" },
    { type: 'Subject', id: K('b'), label: '', unlinkedFrom: 'dataset version' },
  ]), [
    "s_state1 (SubjectState): unlinked from the subject 's'",
    `${K('b')} (Subject): unlinked from the dataset version`,
  ])
  assert.deepEqual(describeUnlinked(undefined), [])
})
