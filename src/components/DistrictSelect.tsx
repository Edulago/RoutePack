import { DISTRICTS } from '../streetMap/districts';
import { SearchSelect } from './SearchSelect';

const OPTIONS = DISTRICTS.map(({ name }) => ({ value: name, label: name }));

/** Only known districts, because the mock places an address by its district. */
export const DistrictSelect = ({ value, onChange }: { value: string; onChange: (value: string) => void }) => (
  <SearchSelect label="Bairro" placeholder="Busque o bairro" value={value} options={OPTIONS} onChange={onChange} />
);
