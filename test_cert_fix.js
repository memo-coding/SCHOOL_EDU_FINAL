const flattenCertificate = (cert) => {
    if (cert.student_id && cert.student_id.user_id) {
        const { user_id, ...studentData } = cert.student_id;
        // Merge user_id fields (which contain personal_info) into student_id
        return {
            ...cert,
            student_id: {
                ...studentData,
                ...user_id
            }
        };
    }
    return cert;
};

// Mock data
const mockCert = {
    _id: 'cert123',
    student_id: {
        _id: 'student123',
        user_id: {
            personal_info: {
                first_name: 'John',
                last_name: 'Doe'
            },
            username: 'johndoe'
        },
        other_student_fields: 'abc'
    }
};

const flattened = flattenCertificate(mockCert);
console.log('Flattened:', JSON.stringify(flattened, null, 2));

if (flattened.student_id.personal_info.first_name === 'John') {
    console.log('SUCCESS: personal_info preserved on student_id');
} else {
    console.log('FAILURE: personal_info missing from student_id');
}

if (flattened.student_id.username === 'johndoe') {
    console.log('SUCCESS: user fields merged into student_id');
} else {
    console.log('FAILURE: user fields not merged');
}
