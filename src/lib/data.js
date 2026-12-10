import { SharedArray } from 'k6/data';

// Massa de dados externa carregada uma única vez e compartilhada entre os VUs.
export const customers = new SharedArray('customers', function () {
  return JSON.parse(open('../../data/customers.json'));
});

export const searchTerms = new SharedArray('search-terms', function () {
  return JSON.parse(open('../../data/search-terms.json'));
});

export function pick(array) {
  return array[Math.floor(Math.random() * array.length)];
}
